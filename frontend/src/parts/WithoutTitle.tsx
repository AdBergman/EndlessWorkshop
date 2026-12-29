import { use, type ReactNode } from "react";
import { TitleIsUnseen } from "./titleIsUnseen";

/** What a cell has to say itself where nobody sees the title of its column: "To propose: ". */
export const WithoutTitle = ({ children }: { children: ReactNode }) => use(TitleIsUnseen) && children;
