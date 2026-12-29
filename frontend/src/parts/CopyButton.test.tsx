import { act, fireEvent, render, screen } from "@testing-library/react";
import { CopyButton } from "./CopyButton";
import { copyText } from "./copyText";

vi.mock("./copyText", () => ({ copyText: vi.fn(async () => true) }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const press = () => act(async () => void fireEvent.click(screen.getByRole("button")));
const wait = (time: number) => act(async () => void vi.advanceTimersByTime(time));

it("says for a moment that it has copied, for as long again after a second press, and leaves nothing behind", async () => {
  const { unmount } = render(<CopyButton text={() => "Unit_Moth"}>Copy the key</CopyButton>);
  await press();
  expect(await vi.mocked(copyText).mock.lastCall?.[0]).toBe("Unit_Moth");
  await wait(1000);
  await press();
  await wait(1000);
  expect(screen.getByRole("button")).toHaveTextContent("Copy the key – copied");
  await wait(1000);
  expect(screen.getByRole("button")).toHaveTextContent(/^Copy the key$/);

  await press();
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
