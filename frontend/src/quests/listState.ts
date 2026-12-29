import { createContext, use } from "react";
import { upTo } from "@/parts/useMedia";

interface ListState {
  isOpen: boolean;
  /** The page has less room, because the list stands beside it. */
  isBeside: boolean;
  toggle: () => void;
}

/** Windows in which the list opens over the page. The same width stands in the CSS modules. */
export const overPage = upTo(1000);

/** The list with all stories and all other quests: QuestList. */
export const ListContext = createContext<ListState>({ isOpen: false, isBeside: false, toggle: () => undefined });

/** Whether the list stands beside the page. Where it does not, a page says itself what a reader needs of it. */
export const useIsBeside = () => use(ListContext).isBeside;
