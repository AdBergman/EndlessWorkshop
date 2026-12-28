import { createContext } from "react";

/** For the file of a player: a preview asks the server for what somebody points at, and that would tell it what stands in the file. */
export const WithoutPreviews = createContext(false);
