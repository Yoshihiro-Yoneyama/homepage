import type { Profile } from "../api/profile";

// The backend accepts only https links already; the page checks again before it renders an href.
export function httpsLinksOf(profile: Profile | null): Profile["links"] {
  return profile?.links.filter((link) => link.url.startsWith("https://")) ?? [];
}
