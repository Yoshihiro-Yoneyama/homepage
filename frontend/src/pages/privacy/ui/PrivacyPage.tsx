import type { Publisher } from "@/entities/publisher";
import { LegalDocument } from "@/widgets/legal-document";
import { FooterPageTitle, Sheet } from "@/widgets/site-layout";
import { privacyPolicyOf } from "../model/privacyPolicy";

export function PrivacyPage({ publisher }: { readonly publisher: Publisher | null }) {
  return (
    <Sheet label="SHEET A-002 — PRIVACY / プライバシーポリシー" back="home" title={<FooterPageTitle id="privacy" />}>
      <LegalDocument versions={privacyPolicyOf(publisher)} />
    </Sheet>
  );
}
