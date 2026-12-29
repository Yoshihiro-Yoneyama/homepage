import { type FooterPageId, footerPages } from "../model/footerPages";

export function FooterPageTitle({ id }: { readonly id: FooterPageId }) {
  const page = footerPages[id];
  return (
    <>
      {page.label} — <span lang="fr">{page.french}</span>
    </>
  );
}
