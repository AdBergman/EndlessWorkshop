import { useState, type ReactNode } from "react";
import { copyText } from "./copyText";

interface CopyButtonProps {
  text: () => string;
  className?: string;
  /** What it copies: "Copy the key". */
  children: ReactNode;
}

/** Copies a text, and says so for a moment. */
export function CopyButton({ text, className = "link", children }: CopyButtonProps) {
  const [said, say] = useState("");
  const copy = async () => {
    say((await copyText(Promise.resolve(text()))) ? "copied" : "not allowed by your browser");
    setTimeout(() => say(""), 1600);
  };
  return (
    <button className={className} onClick={copy}>
      {children}
      <span aria-live="polite">{said && ` – ${said}`}</span>
    </button>
  );
}
