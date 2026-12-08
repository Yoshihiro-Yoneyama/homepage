const ADMIN_HOME = "/admin";

export function returnPath(next: string | null): string {
  if (next === null) {
    return ADMIN_HOME;
  }
  const { pathname, search } = new URL(next, "https://same-origin.invalid");
  const insideAdmin = pathname === ADMIN_HOME || pathname.startsWith(`${ADMIN_HOME}/`);
  return insideAdmin && pathname !== "/admin/login" ? `${pathname}${search}` : ADMIN_HOME;
}
