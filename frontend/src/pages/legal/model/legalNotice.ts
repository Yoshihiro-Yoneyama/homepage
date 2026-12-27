import type { Publisher } from "@/entities/publisher";
import { type LegalSection, type LegalVersion, mailHrefOf } from "@/widgets/legal-document";

export function legalNoticeOf(publisher: Publisher | null): readonly LegalVersion[] {
  return [
    { lang: "fr", name: "Français (texte original)", sections: french(publisher) },
    { lang: "ja", name: "日本語訳", sections: japanese(publisher) },
  ];
}

export function groupedSirenOf(siren: string): string {
  return siren.replace(/(\d{3})(?=\d)/g, "$1 ");
}

export function phoneHrefOf(phone: string): string {
  return `tel:${phone.replace(/ /g, "")}`;
}

function french(publisher: Publisher | null): readonly LegalSection[] {
  if (publisher === null) {
    return [{ heading: "Éditeur du site", paragraphs: ["Ces informations seront bientôt publiées."] }];
  }
  return [
    {
      heading: "Éditeur du site",
      facts: [
        { label: "Nom", value: `${publisher.name} EI` },
        { label: "Statut", value: "Entrepreneur individuel (EI)" },
        ...(publisher.address === null ? [] : [{ label: "Adresse", value: publisher.address }]),
        { label: "Téléphone", value: publisher.phone, href: phoneHrefOf(publisher.phone) },
        { label: "E-mail", value: publisher.email, href: mailHrefOf(publisher.email) },
        { label: "SIREN", value: groupedSirenOf(publisher.siren) },
        ...(publisher.vatNumber === null
          ? []
          : [{ label: "Numéro de TVA intracommunautaire", value: publisher.vatNumber }]),
      ],
    },
    { heading: "Direction de la publication", paragraphs: [publisher.name] },
    {
      heading: "Hébergement",
      paragraphs: [
        "Le site est hébergé par son éditeur, sur son propre serveur. Les coordonnées de l’hébergeur sont celles indiquées ci-dessus.",
        "Les échanges entre les lecteurs et ce serveur passent par le réseau de Cloudflare, Inc. (101 Townsend Street, San Francisco, CA 94107, États-Unis).",
      ],
    },
    {
      heading: "Données personnelles",
      paragraphs: ["La page suivante explique quelles données sont traitées et quels sont vos droits."],
      links: [{ label: "Politique de confidentialité", href: "/privacy" }],
    },
  ];
}

function japanese(publisher: Publisher | null): readonly LegalSection[] {
  if (publisher === null) {
    return [{ heading: "サイトの運営者", paragraphs: ["運営者情報は準備中です。"] }];
  }
  return [
    {
      heading: "サイトの運営者",
      facts: [
        { label: "氏名", value: `${publisher.name} EI` },
        { label: "事業の形", value: "個人事業主（EI）" },
        ...(publisher.address === null ? [] : [{ label: "住所", value: publisher.address }]),
        { label: "電話番号", value: publisher.phone, href: phoneHrefOf(publisher.phone) },
        { label: "メールアドレス", value: publisher.email, href: mailHrefOf(publisher.email) },
        { label: "SIREN", value: groupedSirenOf(publisher.siren) },
        ...(publisher.vatNumber === null
          ? []
          : [{ label: "TVA 番号（付加価値税の番号）", value: publisher.vatNumber }]),
      ],
    },
    { heading: "発行の責任者", paragraphs: [publisher.name] },
    {
      heading: "ホスティング（サーバーの運営）",
      paragraphs: [
        "このサイトは、運営者が自分のサーバーで動かしています。ホスティングの連絡先は、上の運営者のものと同じです。",
        "読者とサーバーの通信は、Cloudflare, Inc.（101 Townsend Street, San Francisco, CA 94107, アメリカ）のネットワークを通ります。",
      ],
    },
    {
      heading: "個人情報",
      paragraphs: ["扱う情報と読者の権利は、次のページにまとめています。"],
      links: [{ label: "プライバシーポリシー", href: "/privacy" }],
    },
  ];
}
