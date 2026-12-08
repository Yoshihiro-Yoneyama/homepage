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
        components={{ a: Link }}
        fallback={<p>本文を表示しています</p>}
      >
        {source}
      </MarkdownHooks>
    </div>
  );
}

function Link({ node: _, href, children, ...rest }: ComponentProps<"a"> & { readonly node?: unknown }) {
  const external = href?.startsWith("http://") === true || href?.startsWith("https://") === true;
  return (
    <a href={href} {...rest} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}
