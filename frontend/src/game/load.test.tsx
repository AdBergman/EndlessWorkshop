import { act, render, screen } from "@testing-library/react";
import { forgetAll, forgetFailed, load, tryAgain, useExtra, useExtraOrFailure } from "./load";

const asked: string[] = [];
let isThere: boolean;

beforeEach(() => {
  forgetAll();
  asked.length = 0;
  isThere = false;
  vi.stubGlobal("fetch", async (address: string) => {
    asked.push(address.replace("/api/game", ""));
    return isThere ? Response.json("there") : Response.json({}, { status: 500 });
  });
});

afterEach(() => vi.unstubAllGlobals());

function Teller({ name, path }: { name: string; path: string }) {
  const { answer, hasFailed } = useExtraOrFailure<string>(path);
  return (
    <p>
      {name}: {answer ?? (hasFailed ? "failed" : "on its way")}
    </p>
  );
}

function Quiet({ path }: { path: string }) {
  return <p>Quiet: {useExtra<string>(path) ?? "nothing"}</p>;
}

const wait = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

describe("an answer that has failed", () => {
  it.each([
    ["another answer", "/places"],
    ["the same answer", "/names"],
  ])("still counts as failed for who stays, when somebody with %s leaves", async (_, path) => {
    const { rerender } = render([<Teller key="a" name="Stays" path="/names" />, <Teller key="b" name="Leaves" path={path} />]);
    await wait();
    expect(screen.getByText("Leaves: failed")).toBeInTheDocument();
    rerender([<Teller key="a" name="Stays" path="/names" />]);
    await wait();
    expect(screen.getByText("Stays: failed")).toBeInTheDocument();
  });

  it("still counts as failed when another place on the page does without it, or a third one forgets what has failed", async () => {
    const page = () => [<Teller key="a" name="Stays" path="/names" />, <Quiet key="b" path="/names" />];
    const { rerender } = render(page());
    await wait();
    rerender(page());
    expect(screen.getByText("Stays: failed")).toBeInTheDocument();
    act(forgetFailed);
    rerender(page());
    expect(screen.getByText("Stays: failed")).toBeInTheDocument();
  });

  it("is asked for again by the next one, once nobody shows it any more", async () => {
    const { unmount } = render(<Teller name="First" path="/names" />);
    await wait();
    unmount();
    isThere = true;
    render(<Teller name="Second" path="/names" />);
    await wait();
    expect(screen.getByText("Second: there")).toBeInTheDocument();
    expect(asked).toEqual(["/names", "/names"]);
  });

  it("comes everywhere after one Try again", async () => {
    render([<Teller key="a" name="One" path="/names" />, <Teller key="b" name="Other" path="/places" />]);
    await wait();
    isThere = true;
    act(tryAgain);
    await wait();
    expect(screen.getByText("One: there")).toBeInTheDocument();
    expect(screen.getByText("Other: there")).toBeInTheDocument();
    await expect(load("/names")).resolves.toBe("there");
  });
});
