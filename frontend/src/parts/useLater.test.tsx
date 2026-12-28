import { act, render, screen } from "@testing-library/react";
import { Component, type ReactNode } from "react";
import { useLater } from "./useLater";

class Around extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false };
  static getDerivedStateFromError = () => ({ hasFailed: true });
  render = () => (this.state.hasFailed ? "It could not be loaded" : this.props.children);
}

function Page({ load, isTime }: { load: () => Promise<{ words: string }>; isTime: boolean }) {
  return <p>The list. {useLater(load, isTime)?.words}</p>;
}

it("loads a part once the rest stands, and not before", async () => {
  const load = vi.fn(async () => ({ words: "The details." }));
  const { rerender } = render(<Page load={load} isTime={false} />);
  expect(load).not.toHaveBeenCalled();
  await act(async () => rerender(<Page load={load} isTime />));
  expect(screen.getByText("The list. The details.")).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(1);
});

it("tells what is around the page when it cannot be loaded", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const load = async () => Promise.reject(new Error("No network"));
  await act(async () => render(<Around><Page load={load} isTime /></Around>));
  expect(screen.getByText("It could not be loaded")).toBeInTheDocument();
  vi.restoreAllMocks();
});
