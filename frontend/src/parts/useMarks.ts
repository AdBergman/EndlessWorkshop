import { useEffect, type RefObject } from "react";

/** Marks the words of a search wherever a word of the place begins with one of them. See `::highlight` in theme.css. */
export function useMarks(place: RefObject<HTMLElement | null>, question: string): void {
  useEffect(() => {
    // An old browser shows the words without marks.
    if (!question.trim() || !place.current || typeof Highlight === "undefined") return;
    const words = question.split(/[\s,]+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]"));
    const search = new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.filter(Boolean).join("|")})`, "giu");
    const texts = document.createTreeWalker(place.current, NodeFilter.SHOW_TEXT);
    const marks = new Highlight();
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      for (const { index, 0: word } of text.data.matchAll(search)) {
        marks.add(new StaticRange({ startContainer: text, startOffset: index, endContainer: text, endOffset: index + word.length }));
      }
    }
    CSS.highlights.set("found", marks);
    return () => void CSS.highlights.delete("found");
  });
}
