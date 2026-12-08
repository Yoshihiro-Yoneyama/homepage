import { useNavigate, useSearchParams } from "react-router";
import { SITE_NAME } from "@/shared/config";
import { returnPath } from "../lib/returnPath";
import * as styles from "./AdminLoginPage.css";
import { LoginForm } from "./LoginForm";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>{SITE_NAME} 管理</h1>
      <LoginForm onLoggedIn={() => navigate(returnPath(searchParams.get("next")), { replace: true })} />
    </main>
  );
}
