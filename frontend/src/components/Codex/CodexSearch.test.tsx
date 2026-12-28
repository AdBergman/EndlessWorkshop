import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CodexSearch from "./CodexSearch";

describe("CodexSearch", () => {
    it("confirms the current query with Enter", async () => {
        const onConfirmQuery = vi.fn();
        render(<CodexSearch value="auriga" onChange={() => {}} resultCount={0} totalCount={12} onConfirmQuery={onConfirmQuery} />);

        await userEvent.type(screen.getByRole("combobox", { name: /search the encyclopedia/i }), "{Enter}");

        expect(onConfirmQuery).toHaveBeenCalledTimes(1);
    });
});
