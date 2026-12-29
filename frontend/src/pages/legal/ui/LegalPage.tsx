import type { Publisher } from "@/entities/publisher";
import { LegalDocument } from "@/widgets/legal-document";
import { footerPageTitle, Sheet } from "@/widgets/site-layout";
import { legalNoticeOf } from "../model/legalNotice";

export function LegalPage({ publisher }: { readonly publisher: Publisher | null }) {
  return (
    <Sheet label="SHEET A-001 — LEGAL / 運営者情報" back="home" title={footerPageTitle("legal")}>
      <LegalDocument versions={legalNoticeOf(publisher)} />
    </Sheet>
  );
}
