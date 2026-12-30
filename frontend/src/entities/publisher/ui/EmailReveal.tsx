import { useEffect, useRef, useState } from "react";
import { mailHrefOf } from "../model/mail";
import * as styles from "./EmailReveal.css";

type Props = { readonly email: string; readonly label: string; readonly className?: string };

export function EmailReveal({ email, label, className }: Props) {
  const [revealed, setRevealed] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (revealed) {
      link.current?.focus();
    }
  }, [revealed]);

  if (!revealed) {
    return (
      <button type="button" className={`${styles.reveal} ${className ?? ""}`} onClick={() => setRevealed(true)}>
        {label}
      </button>
    );
  }
  return (
    <a ref={link} className={className} href={mailHrefOf(email)}>
      {email}
    </a>
  );
}
