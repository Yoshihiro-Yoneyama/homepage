import type { Publisher } from "@/entities/publisher";
import { type LegalLink, type LegalSection, type LegalVersion, mailHrefOf } from "@/widgets/legal-document";

const CLOUDFLARE_POLICY_URL = "https://www.cloudflare.com/privacypolicy/";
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
      : `${publisher.name} EI, éditeur de ce site. Pour toute question sur vos données, écrivez à cette adresse.`;
  const links = contactLinksOf(publisher, "Mentions légales");
  return [
    { heading: "Responsable du traitement", paragraphs: [controller], links },
    {
      heading: "En résumé",
      paragraphs: [
        "Ce site ne propose aux lecteurs ni compte, ni formulaire, ni commentaire. Il n’affiche pas de publicité et ne mesure pas son audience.",
      ],
    },
    {
      heading: "Lecture du site",
      facts: [
        { label: "Données", value: "Adresse IP, page demandée, date et heure, page d’origine, type de navigateur" },
        { label: "Finalité", value: "Afficher le site et le protéger contre les attaques" },
        { label: "Base légale", value: "Intérêt légitime de l’éditeur à fournir un site sûr (article 6.1.f du RGPD)" },
        {
          label: "Destinataires",
          value: "L’éditeur, et Cloudflare, Inc., qui achemine et protège les échanges pour son compte",
        },
        {
          label: "Durée de conservation",
          value:
            "Chez Cloudflare, environ 31 jours pour les données que l’éditeur peut consulter. Les journaux du serveur n’enregistrent pas l’adresse IP et sont remplacés au fil des visites.",
        },
      ],
    },
    {
      heading: "Messages reçus par e-mail",
      facts: [
        { label: "Données", value: "Adresse e-mail, nom et contenu du message" },
        { label: "Finalité", value: "Répondre à votre message" },
        {
          label: "Base légale",
          value:
            "Intérêt légitime de l’éditeur à répondre (article 6.1.f du RGPD), ou mesures précontractuelles si vous demandez une prestation (article 6.1.b)",
        },
        { label: "Destinataires", value: "L’éditeur et son fournisseur de messagerie" },
        {
          label: "Durée de conservation",
          value:
            "Le temps nécessaire à l’échange. Le message est ensuite supprimé, sauf si la loi impose de le conserver.",
        },
      ],
    },
    {
      heading: "Transferts hors de l’Union européenne",
      paragraphs: [
        "Cloudflare est établie aux États-Unis. Elle indique s’appuyer sur le cadre de protection des données entre l’Union européenne et les États-Unis (Data Privacy Framework) et, à défaut, sur les clauses contractuelles types de la Commission européenne.",
      ],
      links: [{ label: "Politique de confidentialité de Cloudflare (en anglais)", href: CLOUDFLARE_POLICY_URL }],
    },
    {
      heading: "Cookies et stockage dans le navigateur",
      paragraphs: [
        "Ce site ne dépose aucun cookie de publicité ou de mesure d’audience. Les éléments ci-dessous servent seulement à son fonctionnement et à sa sécurité. Ils ne demandent donc pas votre consentement.",
      ],
      facts: [
        {
          label: "__cf_bm",
          value:
            "Cookie que Cloudflare peut déposer pour reconnaître les robots. Il expire après 30 minutes d’inactivité.",
        },
        {
          label: "cf_clearance",
          value: "Cookie que Cloudflare peut déposer après un contrôle de sécurité réussi, pour ne pas le répéter.",
        },
        {
          label: "Position de lecture",
          value:
            "Conservée dans le navigateur (sessionStorage) pour revenir au même endroit de la page. Elle est effacée à la fermeture de l’onglet.",
        },
      ],
    },
    {
      heading: "Vos droits",
      paragraphs: [
        "Vous pouvez demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur traitement. Vous pouvez aussi vous opposer à leur traitement et, pour un échange en vue d’une prestation, demander leur portabilité.",
        "Vous pouvez définir ce que deviendront vos données après votre décès.",
        "Pour exercer ces droits, écrivez à l’adresse e-mail indiquée en haut de cette page. L’éditeur répond dans un délai d’un mois.",
        "Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL, l’autorité française de protection des données.",
      ],
      links: [{ label: "Adresser une plainte à la CNIL", href: CNIL_COMPLAINT_URL }],
    },
    {
      heading: "Autres informations",
      paragraphs: [
        "La lecture du site ne demande aucune information de votre part. Aucune décision automatisée n’est prise à partir de vos données.",
        "Cette page est mise à jour avant tout changement dans le traitement des données. Dernière mise à jour le 26 décembre 2026.",
      ],
    },
  ];
}

function japanese(publisher: Publisher | null): readonly LegalSection[] {
  const controller =
    publisher === null
      ? "連絡先は準備中です。"
      : `このサイトの運営者、${publisher.name}（個人事業主）です。情報の扱いについての連絡は、次のアドレスで受け取ります。`;
  const links = contactLinksOf(publisher, "運営者情報");
  return [
    { heading: "情報を扱う責任者", paragraphs: [controller], links },
    {
      heading: "まとめ",
      paragraphs: [
        "このサイトには、読者のアカウント、入力フォーム、コメントはありません。広告は出さず、アクセスの分析もしていません。",
      ],
    },
    {
      heading: "サイトを読むとき",
      facts: [
        { label: "扱う情報", value: "IP アドレス、開いたページ、日時、参照元のページ、ブラウザの種類" },
        { label: "目的", value: "サイトを表示し、攻撃から守るため" },
        { label: "法律の根拠", value: "安全なサイトを届けるという、運営者の正当な利益（GDPR 6 条 1 項 f）" },
        { label: "受け取る人", value: "運営者と、運営者に代わって通信を届けて守る Cloudflare, Inc." },
        {
          label: "残す期間",
          value:
            "Cloudflare で運営者が見られる記録は、およそ 31 日です。サーバーのログには IP アドレスを書かず、古いものから新しいものに入れ替わります。",
        },
      ],
    },
    {
      heading: "メールをもらったとき",
      facts: [
        { label: "扱う情報", value: "メールアドレス、名前、メールの内容" },
        { label: "目的", value: "返事をするため" },
        {
          label: "法律の根拠",
          value:
            "返事をするという、運営者の正当な利益（GDPR 6 条 1 項 f）。仕事の依頼なら、契約の前に必要な手続き（同 b）",
        },
        { label: "受け取る人", value: "運営者と、運営者が使うメールのサービス" },
        {
          label: "残す期間",
          value: "やり取りに必要なあいだです。終わったら消します。法律で残すよう決められているものは残します。",
        },
      ],
    },
    {
      heading: "EU の外への移転",
      paragraphs: [
        "Cloudflare はアメリカの会社です。EU とアメリカのあいだの個人情報保護の枠組み（Data Privacy Framework）に従い、それが使えないときは欧州委員会の標準契約条項に従うと説明しています。",
      ],
      links: [{ label: "Cloudflare のプライバシーポリシー（英語）", href: CLOUDFLARE_POLICY_URL }],
    },
    {
      heading: "Cookie と、ブラウザへの保存",
      paragraphs: [
        "広告やアクセスの分析のための Cookie は使いません。次のものは、サイトを動かし、守るためだけに使います。そのため、同意は求めません。",
      ],
      facts: [
        {
          label: "__cf_bm",
          value: "ロボットを見分けるために、Cloudflare が置くことのある Cookie です。30 分使わないと消えます。",
        },
        {
          label: "cf_clearance",
          value: "安全の確認を通ったあと、確認を繰り返さないために、Cloudflare が置くことのある Cookie です。",
        },
        {
          label: "読んでいた位置",
          value: "ページの同じ位置に戻るために、ブラウザ（sessionStorage）に保存します。タブを閉じると消えます。",
        },
      ],
    },
    {
      heading: "読者の権利",
      paragraphs: [
        "自分の情報を見ること、直すこと、消すこと、使い方を制限することを求められます。使うことに反対することもできます。仕事の依頼のやり取りなら、情報を持ち運べる形で受け取ることも求められます。",
        "自分が亡くなったあとの情報の扱いを、決めておくこともできます。",
        "求めるときは、このページの上にあるメールアドレスに連絡してください。運営者は 1 か月以内に答えます。",
        "権利が守られていないと思ったら、フランスの個人情報保護の機関（CNIL）に申し立てられます。",
      ],
      links: [{ label: "CNIL に申し立てる（フランス語）", href: CNIL_COMPLAINT_URL }],
    },
    {
      heading: "そのほか",
      paragraphs: [
        "サイトを読むために、情報を入力する必要はありません。情報をもとに、自動で何かを決めることもありません。",
        "このページは、情報の扱いを変える前に更新します。最後の更新は 2026 年 12 月 26 日です。",
      ],
    },
  ];
}
