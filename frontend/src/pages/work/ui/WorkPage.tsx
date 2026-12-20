import { Sheet } from "@/widgets/site-layout";

export function WorkPage() {
  return (
    <Sheet
      label="SHEET A-101 — WORKSHOP / このサイトの平面図"
      back={{ to: "/", label: "1F PLAN に戻る" }}
      title="工房 — このサイトの構成"
    >
      {null}
    </Sheet>
  );
}
