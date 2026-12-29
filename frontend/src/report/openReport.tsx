import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies } from "@/game/answers/technologies";
import { winning } from "@/game/answers/winning";
import { forgetAll } from "@/game/load";
import type { WinningAnswer } from "@/game/winningTypes";
import { inventedReport } from "./inventedReport";
import { setLoadedReport } from "./loadedReport";
import ReportPage from "./ReportPage";

/* For tests: the page with an invented report, and a server that remembers what it was asked. */

export const scoreVictory = { key: "EndGameConditionTypeTurnLimit", name: "Most Applause", atTheLastTurn: true };
const winningToday: WinningAnswer = { ...winning, otherWays: [scoreVictory] };

const answers: Record<string, unknown> = {
  "/api/game/info": info,
  "/api/game/winning": winningToday,
  "/api/game/technologies": technologies,
  // The Reed Folk have one of today's in its place.
  "/api/game/technologies/dropped": { Technology_Zyxlamp: "Endless Wick" },
  "/api/game/cities": cities,
};

export const server = {
  /** Everything that went to it: the address, and what was sent with it. */
  sent: [] as string[],
  /** These fail. */
  blocked: [] as string[],
  example: async () => Response.json(inventedReport),
};

export function startServer() {
  forgetAll();
  localStorage.clear();
  // Whoever works with the filters open finds them open. It is the only thing that the browser keeps.
  localStorage.setItem("filtersOpen", "true");
  sessionStorage.clear();
  setLoadedReport(null);
  server.sent = [];
  server.blocked = [];
  server.example = async () => Response.json(inventedReport);
  vi.stubGlobal("fetch", async (address: string, options?: RequestInit) => {
    server.sent.push(`${address} ${JSON.stringify(options ?? "")}`);
    if (address.endsWith(".json")) return server.example();
    const isThere = address in answers && !server.blocked.includes(address.replace("/api/game", ""));
    return isThere ? Response.json(answers[address]) : Response.json({}, { status: 404 });
  });
}

export const fileWith = (text: string, name = "mine.json") => new File([text], name, { type: "application/json" });
export const theFile = (changes: object = {}) => fileWith(JSON.stringify({ ...inventedReport, ...changes }));

export function openPage(address = "/summary") {
  const router = createMemoryRouter(
    [
      {
        path: "summary",
        // As in the frame of the site, which writes the title.
        element: (
          <>
            <PageSeo {...publicRouteSeo.summary} />
            <ReportPage />
          </>
        ),
      },
      { path: "*", element: <p>Another page</p> },
    ],
    { initialEntries: [address] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

export const choose = async (file: File) => void fireEvent.change(document.querySelector("input[type=file]")!, { target: { files: [file] } });

export function onAPhone() {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  // jsdom has no dialogs. The filters are one there.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
}

/** Chooses an empire in the filters: "All empires". */
export const whose = (name: string) =>
  userEvent.click(within(screen.getByRole("group", { name: "Empire" })).getByRole("button", { name: (words) => words.replace(/ \d+$/, "") === name }));

/** Long enough for a preview, which would ask the server. */
export const restOn = async (link: HTMLElement) => {
  await userEvent.hover(link);
  await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
};

export const rowsOf = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent.trim()));

export const goTo = (tab: string) =>
  userEvent.click(within(screen.getByRole("navigation", { name: "Parts of the report" })).getByRole("link", { name: tab }));
