const ADMIN_HOME = "/admin";
const BASE = "https://same-origin.invalid";

export function returnPath(next: string | null): string {
  if (next === null || !URL.canParse(next, BASE)) {
    return ADMIN_HOME;
  }
  const { pathname, search } = new URL(next, BASE);
  const insideAdmin = pathname === ADMIN_HOME || pathname.startsWith(`${ADMIN_HOME}/`);
  return insideAdmin && pathname !== "/admin/login" ? `${pathname}${search}` : ADMIN_HOME;
}
