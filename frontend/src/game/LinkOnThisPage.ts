import { createContext, type ReactNode } from "react";
import type { Ref } from "./types";

/** Undefined: the link leads where it leads everywhere. */
export type LinkTo = (thing: Ref, words: ReactNode) => ReactNode;

/** A page that shows some things itself draws the links to them. */
export const LinkOnThisPage = createContext<LinkTo>(() => undefined);
