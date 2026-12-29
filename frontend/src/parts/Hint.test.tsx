import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Hint } from "./Hint";

it("goes with Escape, also when the mouse has opened it, and nothing under it hears that", async () => {
  const onEscape = vi.fn();
  document.addEventListener("keydown", onEscape);
  render(
    <Hint content="Loses 10% Health">
      <a href="/bleeding">Bleeding</a>
    </Hint>,
  );
  await userEvent.hover(screen.getByRole("link"));
  expect(await screen.findByRole("tooltip")).toHaveTextContent("Loses 10% Health");
  expect(screen.getByRole("link")).toHaveAccessibleDescription("Loses 10% Health");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  expect(onEscape).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  expect(onEscape).toHaveBeenCalledOnce();
  document.removeEventListener("keydown", onEscape);
});
