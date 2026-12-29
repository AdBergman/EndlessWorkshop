import { useEffect, useState, type ReactNode } from "react";
import { copyText } from "./copyText";

interface CopyButtonProps {
  text: () => string;
  className?: string;
  /** What it copies: "Copy the key". */
  children: ReactNode;
}

/** Copies a text, and says so for a moment. */
export function CopyButton({ text, className = "link", children }: CopyButtonProps) {
  // Every press says something new, also when the words are the same.
  const [said, say] = useState<{ words: string }>();
  const copy = async () => say({ words: (await copyText(Promise.resolve(text()))) ? "copied" : "not allowed by your browser" });
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => say(undefined), 1600);
    return () => clearTimeout(timer);
  }, [said]);
  return (
    <button className={className} onClick={copy}>
      {children}
      <span aria-live="polite">{said && ` – ${said.words}`}</span>
    </button>
  );
}
