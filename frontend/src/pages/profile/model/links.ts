import type { Profile } from "@/entities/profile";

export function httpsLinksOf(profile: Profile | null): Profile["links"] {
  return profile?.links.filter((link) => link.url.startsWith("https://")) ?? [];
}
