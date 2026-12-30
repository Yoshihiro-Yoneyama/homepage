import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import type { Heading } from "@/shared/ui";
import { currentHeadingOf, type HeadingPosition } from "../model/currentHeading";
import * as styles from "./TableOfContents.css";

export function TableOfContents({ headings }: { readonly headings: readonly Heading[] }) {
  const { state } = useLocation();
  const [current, setCurrent] = useState(headings[0]?.id);
  useEffect(() => {
    const followReading = () => setCurrent(currentHeadingOf(positionsOf(headings), isAtPageEnd()));
    window.addEventListener("scroll", followReading, { passive: true });
    return () => window.removeEventListener("scroll", followReading);
  }, [headings]);
  const shallowest = Math.min(...headings.map((heading) => heading.depth));

  return (
    <nav className={styles.contents} aria-label="目次">
      <p className={styles.label} aria-hidden="true">
        目次
      </p>
      <ol className={styles.list}>
        {headings.map(({ id, depth, text }) => (
          <li key={id} className={depth > shallowest ? styles.nested : undefined}>
            <Link
              className={styles.link}
              to={`#${id}`}
              state={state}
              aria-current={id === current ? "location" : undefined}
              onClick={() => document.getElementById(id)?.focus({ preventScroll: true })}
            >
              {text}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function positionsOf(headings: readonly Heading[]): readonly HeadingPosition[] {
  return headings.flatMap(({ id }) => {
    const heading = document.getElementById(id);
    return heading === null ? [] : [{ id, top: heading.getBoundingClientRect().top }];
  });
}

function isAtPageEnd(): boolean {
  return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
}
