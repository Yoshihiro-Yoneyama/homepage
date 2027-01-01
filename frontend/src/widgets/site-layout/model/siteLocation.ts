import type { UIMatch } from "react-router";
import { type FooterPageId, footerPages, isFooterPageId } from "./footerPages";
import { type Section, type SectionId, sectionOf, sections } from "./sections";

type RoomHandle = {
  readonly section: SectionId;
  readonly crumb?: (loaderData: unknown) => string | undefined;
  readonly roomSearch?: (historyState: unknown) => string;
};

type FooterPageHandle = {
  readonly footerPage: FooterPageId;
};

export type SiteHandle = RoomHandle | FooterPageHandle;

export type Crumb = {
  readonly label: string;
  readonly path: string;
  readonly current: boolean;
};

export type SiteLocation = {
  readonly section: SectionId | undefined;
  readonly crumbs: readonly Crumb[];
};

export function siteLocationOf(matches: readonly UIMatch[], historyState: unknown): SiteLocation {
  const located = matches
    .flatMap((match) => (isSiteHandle(match.handle) ? [{ match, handle: match.handle }] : []))
    .at(-1);
  const home = sectionOf("home");
  if (located === undefined) {
    return { section: undefined, crumbs: [{ ...roomCrumb(home), current: false }] };
  }
  const { match, handle } = located;
  if ("footerPage" in handle) {
    return {
      section: undefined,
      crumbs: [
        { ...roomCrumb(home), current: false },
        { ...footerPageCrumb(handle.footerPage), current: true },
      ],
    };
  }
  const leaf = handle.crumb?.(match.loaderData);
  const room = roomCrumb(sectionOf(handle.section));
  const crumbs: readonly Omit<Crumb, "current">[] = [
    ...(handle.section === "home" ? [] : [roomCrumb(home)]),
    { ...room, path: `${room.path}${handle.roomSearch?.(historyState) ?? ""}` },
    ...(leaf === undefined ? [] : [{ label: leaf, path: match.pathname }]),
  ];
  return {
    section: handle.section,
    crumbs: crumbs.map((crumb, index) => ({ ...crumb, current: index === crumbs.length - 1 })),
  };
}

function roomCrumb({ room, path }: Section): Omit<Crumb, "current"> {
  return { label: room, path };
}

function footerPageCrumb(id: FooterPageId): Omit<Crumb, "current"> {
  const { label, path } = footerPages[id];
  return { label, path };
}

function isSiteHandle(handle: unknown): handle is SiteHandle {
  return isRoomHandle(handle) || isFooterPageHandle(handle);
}

function isFooterPageHandle(handle: unknown): handle is FooterPageHandle {
  return typeof handle === "object" && handle !== null && "footerPage" in handle && isFooterPageId(handle.footerPage);
}

function isRoomHandle(handle: unknown): handle is RoomHandle {
  return (
    typeof handle === "object" &&
    handle !== null &&
    "section" in handle &&
    sections.some((section) => section.id === handle.section)
  );
}
