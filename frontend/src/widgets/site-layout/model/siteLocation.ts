import type { UIMatch } from "react-router";
import { type Section, type SectionId, sectionOf, sections } from "./sections";

export type SiteHandle = {
  readonly section: SectionId;
  readonly crumb?: (loaderData: unknown) => string | undefined;
};

export type Crumb = {
  readonly label: string;
  readonly path: string;
  readonly current: boolean;
};

export type SiteLocation = {
  readonly section: SectionId | undefined;
  readonly crumbs: readonly Crumb[];
};

export function siteLocationOf(matches: readonly UIMatch[]): SiteLocation {
  const located = matches
    .flatMap((match) => (isSiteHandle(match.handle) ? [{ match, handle: match.handle }] : []))
    .at(-1);
  const home = sectionOf("home");
  if (located === undefined) {
    return { section: undefined, crumbs: [{ label: home.room, path: home.path, current: false }] };
  }
  const { match, handle } = located;
  const leaf = handle.crumb?.(match.loaderData);
  const rooms = handle.section === "home" ? [home] : [home, sectionOf(handle.section)];
  const crumbs = [
    ...rooms.map((section) => ({ label: crumbLabel(section), path: section.path })),
    ...(leaf === undefined ? [] : [{ label: leaf, path: match.pathname }]),
  ];
  return {
    section: handle.section,
    crumbs: crumbs.map((crumb, index) => ({ ...crumb, current: index === crumbs.length - 1 })),
  };
}

function crumbLabel(section: Section): string {
  return section.id === "home" ? section.room : `${section.room} — ${section.label}`;
}

function isSiteHandle(handle: unknown): handle is SiteHandle {
  return (
    typeof handle === "object" &&
    handle !== null &&
    "section" in handle &&
    sections.some((section) => section.id === handle.section)
  );
}
