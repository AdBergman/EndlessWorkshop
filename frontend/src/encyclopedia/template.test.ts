import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sections } from "@/app/sections";

/** The server writes the pages of the encyclopedia into this file. It has no script of ours, so its links stand in it by hand. */
const page = new DOMParser().parseFromString(readFileSync("encyclopedia.html", "utf8"), "text/html");

const linksIn = (place: string) =>
  [...page.querySelectorAll(`${place} a`)].map((link) => ({ name: link.textContent, address: link.getAttribute("href") }));
const namesAndAddresses = (pages: { name: string; address: string }[]) => pages.map(({ name, address }) => ({ name, address }));

describe("the html file of the encyclopedia", () => {
  it("has the sections of the site in its header and its foot", () => {
    expect(linksIn("header nav")).toEqual(namesAndAddresses(sections));
    expect(linksIn("footer")).toEqual([...namesAndAddresses(sections), { name: "Encyclopedia", address: "/encyclopedia" }]);
  });

  it("says at once what the site is, as the living pages do", () => {
    const words = page.querySelector(".site-brand small")!.textContent!;
    expect(readFileSync("src/app/Shell.tsx", "utf8")).toContain(`<small>${words}</small>`);
  });

  it("has the search and My faction at the end of its header, each with a way to it", () => {
    expect([...page.querySelectorAll("header > a:not(.site-brand)")].map((link) => link.getAttribute("href"))).toEqual(["/codex", "/factions#my-game"]);
  });

  it("has one empty place for the page, and is not for a search as it is", () => {
    expect([...page.querySelectorAll("main")].map((main) => main.innerHTML)).toEqual([""]);
    expect(page.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
  });
});
