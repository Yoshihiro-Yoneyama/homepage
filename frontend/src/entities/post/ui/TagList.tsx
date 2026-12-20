import { Link } from "react-router";
import * as styles from "./TagList.css";

export function TagList({ tags }: { readonly tags: readonly string[] }) {
  if (tags.length === 0) {
    return null;
  }
  return (
    <ul className={styles.list} aria-label="タグ">
      {tags.map((tag) => (
        <li key={tag}>
          <Link className={styles.link} to={{ pathname: "/posts", search: `?${new URLSearchParams({ tag })}` }}>
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
