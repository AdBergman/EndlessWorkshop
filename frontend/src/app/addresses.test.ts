import { describe, expect, it } from "vitest";
import { addresses } from "@/game/answers/addresses";
import { addressOf } from "./addresses";

/** The server has the same table for old links and for search engines. Its test writes the file, one thing of each kind. */
describe("the address of a thing", () => {
  it.each(addresses)("is the one that the server knows for the kind $thing.kind", ({ thing, address }) => {
    const [page] = (addressOf(thing) ?? "/codex").split("?");
    expect(address ?? page).toBe(address ? addressOf(thing) : "/codex");
  });
});
