import type { ComponentProps } from "react";
import { MarkdownHooks } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { rehypeHighlightCode } from "./highlight";
import * as styles from "./Markdown.css";

export function Markdown({ source }: { readonly source: string }) {
  return (
    <div className={styles.prose}>
      <MarkdownHooks
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize, rehypeHighlightCode]}
        components={{ a: Link, img: Image }}
        fallback={<p>本文を表示しています</p>}
      >
        {source}
      </MarkdownHooks>
    </div>
  );
}

const OWN_IMAGE = /^\/images\/[0-9a-f]{64}\.(jpg|png)$/;

function Image({ src, alt }: ComponentProps<"img"> & { readonly node?: unknown }) {
  if (typeof src !== "string" || !OWN_IMAGE.test(src)) {
    return <span className={styles.blockedImage}>[画像: {alt}]</span>;
  }
  return <img className={styles.image} src={src} alt={alt ?? ""} loading="lazy" decoding="async" />;
}

function Link({ node: _, href, children, ...rest }: ComponentProps<"a"> & { readonly node?: unknown }) {
  const external = href?.startsWith("http://") === true || href?.startsWith("https://") === true;
  return (
    <a href={href} {...rest} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}
