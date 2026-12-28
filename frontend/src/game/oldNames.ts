import type { Ref } from "./types";

/** Old addresses say "kin" for Kin of Sheredyn, and some the word in the key, which can be a quite different one. */
export function isCalled(faction: Ref | undefined, oldName: string): boolean {
  if (!oldName) return true;
  if (!faction) return false;
  const [called, name, key] = [oldName, faction.name, faction.key].map(plain);
  return name.includes(called) || called.includes(name) || [called, `faction${called}`, `minorfaction${called}`].includes(key);
}

/** Without capitals, spaces and signs. */
export const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
