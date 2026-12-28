import type { Ref } from "@/game/types";

export const placeOfChapter = (chapter: number) => `chapter-${chapter}`;

/** The map of a story, at one of its chapters. */
export const storyAddress = ({ key }: Ref, chapter?: number) =>
  `/quests?faction=${encodeURIComponent(key)}${chapter ? `#${placeOfChapter(chapter)}` : ""}`;
