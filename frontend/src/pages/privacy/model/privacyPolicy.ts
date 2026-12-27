import type { Publisher } from "@/entities/publisher";
import { type LegalLink, type LegalSection, type LegalVersion, mailHrefOf } from "@/widgets/legal-document";

const CLOUDFLARE_POLICY_URL = "https://www.cloudflare.com/privacypolicy/";
const GOOGLE_POLICY_URL = "https://policies.google.com/privacy";
const GOOGLE_TRANSFERS_URL = "https://policies.google.com/privacy/frameworks";
const CNIL_COMPLAINT_URL = "https://cnil.fr/fr/adresser-une-plainte";

export function privacyPolicyOf(publisher: Publisher | null): readonly LegalVersion[] {
  return [
    { lang: "fr", name: "Français (texte original)", sections: french(publisher) },
    { lang: "ja", name: "日本語訳", sections: japanese(publisher) },
  ];
}

function contactLinksOf(publisher: Publisher | null, legalNotice: string): readonly LegalLink[] {
  const legal = { label: legalNotice, href: "/legal" };
  return publisher === null ? [legal] : [{ label: publisher.email, href: mailHrefOf(publisher.email) }, legal];
}

function french(publisher: Publisher | null): readonly LegalSection[] {
  const controller =
    publisher === null
      ? "Les coordonnées seront bientôt publiées."
      : `${publisher.name} EI, éditeur de ce site, est responsable du traitement de vos données personnelles. Pour toute question, écrivez à l’adresse ci-dessous.`;
  const links = contactLinksOf(publisher, "Mentions légales");
  return [
    { heading: "1. Responsable du traitement", paragraphs: [controller], links },
    {
      heading: "2. Données collectées",
      paragraphs: [
        "Ce site ne propose aux visiteurs ni compte, ni formulaire, ni commentaires.",
        "Votre navigateur transmet automatiquement les données de visite, sans lesquelles les pages ne peuvent pas vous être envoyées. L’envoi d’un e-mail est facultatif.",
      ],
      facts: [
        {
          label: "Visite du site",
          value:
            "Adresse IP, date et heure, méthode et adresse de la page demandée (paramètres compris), résultat, taille et durée de la réponse, page d’origine et type de navigateur",
        },
        { label: "Échange par e-mail", value: "Adresse e-mail, nom et contenu de vos messages" },
      ],
    },
    {
      heading: "3. Finalités et bases légales",
      paragraphs: [
        "L’éditeur utilise vos données uniquement pour les finalités ci-dessous. Il ne procède ni à un profilage, ni à une décision entièrement automatisée produisant des effets juridiques.",
      ],
      facts: [
        {
          label: "Fonctionnement et sécurité du site",
          value:
            "Afficher les pages, détecter et empêcher les accès malveillants, et enquêter en cas d’incident. Base légale : intérêt légitime de l’éditeur à assurer le fonctionnement et la sécurité du site (article 6.1.f du RGPD).",
        },
        {
          label: "Réponse à vos messages",
          value:
            "Vous répondre et assurer le suivi de l’échange. Base légale : intérêt légitime de l’éditeur à répondre à ses correspondants (article 6.1.f), ou mesures précontractuelles prises à votre demande si vous sollicitez une prestation (article 6.1.b).",
        },
      ],
    },
    {
      heading: "4. Destinataires",
      paragraphs: [
        "Vos données ne sont ni vendues, ni cédées. Seuls l’éditeur et les prestataires ci-dessous les traitent. Elles peuvent aussi être communiquées aux autorités lorsque la loi l’exige.",
      ],
      facts: [
        { label: "Cloudflare, Inc.", value: "Acheminement et protection du trafic du site" },
        {
          label: "Google (Gmail)",
          value:
            "Réception, envoi et stockage des e-mails. Google traite aussi certaines données pour ses propres finalités, comme la sécurité et l’amélioration de ses services.",
        },
      ],
      links: [{ label: "Règles de confidentialité de Google", href: GOOGLE_POLICY_URL }],
    },
    {
      heading: "5. Transferts hors de l’Union européenne",
      paragraphs: [
        "Cloudflare, Inc. est établie aux États-Unis. Elle indique s’appuyer sur le cadre de protection des données UE–États-Unis (Data Privacy Framework) et, à défaut, sur les clauses contractuelles types de la Commission européenne.",
        "Google peut traiter les e-mails hors de l’Union européenne, notamment aux États-Unis. Google indique s’appuyer sur les décisions d’adéquation de la Commission européenne, dont ce même cadre, et, à défaut, sur les clauses contractuelles types.",
      ],
      links: [
        { label: "Politique de confidentialité de Cloudflare (en anglais)", href: CLOUDFLARE_POLICY_URL },
        { label: "Cadres juridiques des transferts de données de Google", href: GOOGLE_TRANSFERS_URL },
      ],
    },
    {
      heading: "6. Durée de conservation",
      paragraphs: [
        "Les données sont supprimées à l’issue des durées ci-dessous. Celles qui sont nécessaires au traitement d’un incident de sécurité, ou que la loi impose de garder, peuvent être conservées plus longtemps.",
      ],
      facts: [
        { label: "Journal d’accès du serveur, avec l’adresse IP", value: "30 jours au plus" },
        {
          label: "Données de visite chez Cloudflare",
          value: "Environ 31 jours pour celles que l’éditeur peut consulter",
        },
        {
          label: "E-mails",
          value:
            "3 ans au plus après le dernier échange. Après leur suppression, Google peut en garder des copies de sauvegarde pendant 6 mois au plus.",
        },
      ],
    },
    {
      heading: "7. Cookies et stockage dans le navigateur",
      paragraphs: [
        "Ce site n’utilise que les cookies et le stockage strictement nécessaires à son fonctionnement et à sa sécurité. Votre consentement n’est donc pas demandé.",
        "Les pages du site ne chargent aucun contenu depuis un site tiers. Les polices et les images proviennent du site lui-même.",
      ],
      facts: [
        {
          label: "__cf_bm (Cloudflare)",
          value: "Distinguer les visiteurs des robots. Déposé si nécessaire, il expire après 30 minutes d’inactivité.",
        },
        {
          label: "cf_clearance (Cloudflare)",
          value:
            "Mémoriser la réussite d’un contrôle de sécurité, pour ne pas le répéter. Déposé seulement après un tel contrôle.",
        },
        {
          label: "Position de lecture (sessionStorage)",
          value:
            "Revenir au même endroit de la page. Elle reste dans votre navigateur et disparaît à la fermeture de l’onglet.",
        },
      ],
    },
    {
      heading: "8. Sécurité",
      paragraphs: [
        "Les échanges entre votre navigateur et le site sont chiffrés (HTTPS). L’accès aux données conservées sur le serveur et à l’administration du site est réservé à l’éditeur.",
      ],
    },
    {
      heading: "9. Vos droits",
      paragraphs: [
        "Quel que soit votre pays de résidence, vous pouvez demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur traitement. Pour les échanges liés à une prestation, vous pouvez aussi demander leur portabilité.",
        "Vous pouvez à tout moment vous opposer, pour des raisons tenant à votre situation particulière, aux traitements fondés sur l’intérêt légitime.",
        "Vous pouvez également définir des directives sur le sort de vos données après votre décès.",
        "Pour exercer vos droits, écrivez à l’adresse e-mail indiquée à la section 1. Une réponse vous est apportée dans le délai prévu par le RGPD, en principe un mois.",
        "Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL, l’autorité française de protection des données.",
      ],
      links: [{ label: "Adresser une plainte à la CNIL", href: CNIL_COMPLAINT_URL }],
    },
    {
      heading: "10. Modification de cette politique",
      paragraphs: [
        "Cette politique peut être mise à jour, notamment si le site ou la loi évolue. La version en vigueur est celle publiée sur cette page.",
        "Dernière mise à jour le 26 décembre 2026.",
      ],
    },
  ];
}

function japanese(publisher: Publisher | null): readonly LegalSection[] {
  const controller =
    publisher === null
      ? "連絡先は準備中です。"
      : `当サイトの運営者である ${publisher.name}（個人事業主）が、個人情報を管理します。お問い合わせは、次のメールアドレスで受け付けます。`;
  const links = contactLinksOf(publisher, "運営者情報");
  return [
    { heading: "1. 個人情報の管理者", paragraphs: [controller], links },
    {
      heading: "2. 取得する情報",
      paragraphs: [
        "当サイトには、読者のアカウント登録、入力フォーム、コメント欄はありません。",
        "アクセスの情報は、ページをお届けするために必要なもので、ブラウザから自動的に送信されます。メールの送信は任意です。",
      ],
      facts: [
        {
          label: "サイトの閲覧",
          value:
            "IP アドレス、日時、リクエストの方法と閲覧したページの URL（クエリ文字列を含む）、リクエストの結果、応答の大きさとかかった時間、参照元のページ、ブラウザの種類",
        },
        { label: "メールでのお問い合わせ", value: "メールアドレス、お名前、メールの内容" },
      ],
    },
    {
      heading: "3. 利用目的と法的根拠",
      paragraphs: [
        "運営者は、取得した情報を次の目的にだけ利用します。プロファイリングや、法的な効果を伴う完全に自動化された決定には利用しません。",
      ],
      facts: [
        {
          label: "サイトの運営と安全の確保",
          value:
            "ページの表示、不正なアクセスの検知と防止、問題が起きたときの調査のため。法的根拠は、サイトを安全に運営するという運営者の正当な利益です（GDPR 第 6 条 1 項 f）。",
        },
        {
          label: "お問い合わせへの対応",
          value:
            "ご返信と、その後のやり取りのため。法的根拠は、お問い合わせに答えるという運営者の正当な利益です（同項 f）。お仕事のご依頼の場合は、ご依頼に基づく契約前の手続きです（同項 b）。",
        },
      ],
    },
    {
      heading: "4. 情報を受け取る相手",
      paragraphs: [
        "取得した情報を、販売したり譲渡したりすることはありません。情報を扱うのは、運営者と次のサービス提供会社だけです。法令に基づいて、公的機関に提供することがあります。",
      ],
      facts: [
        { label: "Cloudflare, Inc.", value: "サイトの通信の中継と保護" },
        {
          label: "Google（Gmail）",
          value:
            "メールの受信、送信、保管。Google は、サービスの安全確保や改善など、自社の目的でも一部の情報を扱います。",
        },
      ],
      links: [{ label: "Google のプライバシーポリシー", href: GOOGLE_POLICY_URL }],
    },
    {
      heading: "5. EU 域外への移転",
      paragraphs: [
        "Cloudflare, Inc. は米国の会社です。同社は、EU と米国のデータプライバシー枠組み（Data Privacy Framework）に基づき、それによれない場合は欧州委員会の標準契約条項に基づいて情報を移転すると説明しています。",
        "Google は、メールを米国などの EU 域外で扱うことがあります。同社は、上の枠組みを含む欧州委員会の十分性認定に基づき、それによれない場合は標準契約条項に基づいて情報を移転すると説明しています。",
      ],
      links: [
        { label: "Cloudflare のプライバシーポリシー（英語）", href: CLOUDFLARE_POLICY_URL },
        { label: "Google のデータ移転に関する法的な枠組み", href: GOOGLE_TRANSFERS_URL },
      ],
    },
    {
      heading: "6. 保存期間",
      paragraphs: [
        "情報は、次の期間が過ぎたら削除します。セキュリティ上の問題への対応に必要なものと、法令で保存が義務付けられているものは、これより長く保存することがあります。",
      ],
      facts: [
        { label: "サーバーのアクセスログ（IP アドレスを含む）", value: "最長 30 日" },
        { label: "Cloudflare が保存するアクセスの情報", value: "運営者が閲覧できるものは約 31 日" },
        {
          label: "メール",
          value: "最後のやり取りから最長 3 年。削除したあとも、Google のバックアップに最長 6 か月残ることがあります。",
        },
      ],
    },
    {
      heading: "7. Cookie とブラウザへの保存",
      paragraphs: [
        "当サイトが利用するのは、サイトの動作と安全のためにどうしても必要な Cookie とブラウザへの保存だけです。そのため、同意の確認は表示しません。",
        "当サイトのページは、ほかのサイトからコンテンツを読み込みません。フォントと画像も、当サイトから配信しています。",
      ],
      facts: [
        {
          label: "__cf_bm（Cloudflare）",
          value: "人とロボットを見分けるため。必要なときに設定され、30 分間アクセスがないと失効します。",
        },
        {
          label: "cf_clearance（Cloudflare）",
          value: "セキュリティの確認を通ったことを記録し、繰り返さないため。確認を行ったときだけ設定されます。",
        },
        {
          label: "閲覧位置（sessionStorage）",
          value: "ページの同じ位置に戻るため。お使いのブラウザの中だけに保存され、タブを閉じると消えます。",
        },
      ],
    },
    {
      heading: "8. 安全管理",
      paragraphs: [
        "ブラウザと当サイトの通信は、暗号化（HTTPS）しています。サーバーに保存した情報と管理画面には、運営者だけがアクセスできます。",
      ],
    },
    {
      heading: "9. ご本人の権利",
      paragraphs: [
        "お住まいの国にかかわらず、ご自身の情報の開示、訂正、削除、利用の制限を請求できます。お仕事のご依頼に関するやり取りについては、データポータビリティ（情報を移行できる形で受け取ること）も請求できます。",
        "正当な利益に基づく利用に対しては、ご自身の事情を理由に、いつでも異議を申し立てられます。",
        "ご自身が亡くなったあとの情報の取り扱いについて、指示を定めておくこともできます。",
        "請求は、第 1 項のメールアドレスで受け付けます。GDPR が定める期間内（原則として 1 か月以内）に回答します。",
        "権利が守られていないとお考えの場合は、フランスのデータ保護機関である CNIL に苦情を申し立てられます。",
      ],
      links: [{ label: "CNIL に苦情を申し立てる（フランス語）", href: CNIL_COMPLAINT_URL }],
    },
    {
      heading: "10. 本ポリシーの変更",
      paragraphs: [
        "サイトの内容や法令の変更などに応じて、本ポリシーを改定することがあります。最新の内容は、このページに掲載します。",
        "最終更新日：2026 年 12 月 26 日",
      ],
    },
  ];
}
