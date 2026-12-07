import datetime
import json
import re
import subprocess
import sys
import urllib.request
from dataclasses import dataclass
from pathlib import Path

EOL_WARNING_DAYS = 180
ENDOFLIFE_API = "https://endoflife.date/api/{product}.json"


@dataclass(frozen=True)
class Runtime:
    name: str
    product: str
    file: str
    pattern: str
    lts_only: bool


RUNTIMES = [
    Runtime("Node.js", "nodejs", "web/Dockerfile", r"FROM node:(\d+)", lts_only=True),
    Runtime("Java (Temurin)", "eclipse-temurin", "backend/Dockerfile", r"FROM eclipse-temurin:(\d+)", lts_only=True),
    Runtime("PostgreSQL", "postgresql", "docker-compose.yaml", r"image:\s*postgres:(\d+)", lts_only=False),
]


def current_major(runtime: Runtime) -> int:
    match = re.search(runtime.pattern, Path(runtime.file).read_text())
    if match is None:
        raise SystemExit(f"{runtime.file} から {runtime.name} の版を読めません")
    return int(match.group(1))


def cycles(product: str) -> list[dict]:
    with urllib.request.urlopen(ENDOFLIFE_API.format(product=product), timeout=30) as response:
        return json.load(response)


def major_of(cycle: dict) -> int:
    return int(str(cycle["cycle"]).split(".")[0])


def is_lts_by(value: object, day: datetime.date) -> bool:
    return value is True or is_on_or_before(value, day)


def is_on_or_before(value: object, day: datetime.date) -> bool:
    return isinstance(value, str) and datetime.date.fromisoformat(value) <= day


def findings(runtime: Runtime, today: datetime.date) -> list[tuple[str, str]]:
    current = current_major(runtime)
    all_cycles = cycles(runtime.product)
    usable = [
        cycle for cycle in all_cycles
        if is_on_or_before(cycle.get("releaseDate"), today)
        and (not runtime.lts_only or is_lts_by(cycle.get("lts"), today))
    ]
    newest = max((major_of(cycle) for cycle in usable), default=current)
    results = []
    if newest > current:
        results.append((
            f"{runtime.name} {newest} が使えます（今は {current}）",
            f"`{runtime.file}` は {runtime.name} {current} です。{newest} が使える版になりました。"
            f"リリースノートを確かめて、手で上げます。\n\nhttps://endoflife.date/{runtime.product}",
        ))
    current_cycle = next((cycle for cycle in all_cycles if major_of(cycle) == current), None)
    eol = current_cycle.get("eol") if current_cycle else None
    if isinstance(eol, str) and datetime.date.fromisoformat(eol) - today <= datetime.timedelta(days=EOL_WARNING_DAYS):
        results.append((
            f"{runtime.name} {current} のサポートが {eol} に終わります",
            f"`{runtime.file}` の {runtime.name} {current} は、{eol} にサポートが終わります。それまでに新しい版へ上げます。"
            f"\n\nhttps://endoflife.date/{runtime.product}",
        ))
    return results


def open_issue_titles() -> set[str]:
    output = subprocess.run(
        ["gh", "issue", "list", "--state", "open", "--limit", "200", "--json", "title", "--jq", ".[].title"],
        check=True, capture_output=True, text=True,
    ).stdout
    return set(output.splitlines())


def main() -> None:
    dry_run = "--dry-run" in sys.argv
    today = datetime.date.today()
    all_findings = [finding for runtime in RUNTIMES for finding in findings(runtime, today)]
    existing = set() if dry_run else open_issue_titles()
    for title, body in all_findings:
        if title in existing:
            print(f"既に Issue がある: {title}")
        elif dry_run:
            print(f"Issue を作る: {title}")
        else:
            subprocess.run(["gh", "issue", "create", "--title", title, "--body", body], check=True)
            print(f"Issue を作った: {title}")
    if not all_findings:
        print("知らせることはありません")


if __name__ == "__main__":
    main()
