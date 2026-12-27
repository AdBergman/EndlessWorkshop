import { renderHook, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { useLoadForEntry } from "./useLoadForEntry";

function useFailingDataset(request: () => void, entryKey: string | null) {
    const [loading, setLoading] = useState(false);

    useLoadForEntry(entryKey, {
        loaded: false,
        loading,
        load: async () => {
            request();
            setLoading(true);
            await Promise.resolve();
            setLoading(false);
        },
    });
}

describe("useLoadForEntry", () => {
    it("asks once when a request fails, and again only for another entry", async () => {
        const request = vi.fn();
        const { rerender } = renderHook(({ entryKey }) => useFailingDataset(request, entryKey), {
            initialProps: { entryKey: "Unit_A" as string | null },
        });

        await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
        await new Promise((resolve) => setTimeout(resolve, 40));
        expect(request).toHaveBeenCalledTimes(1);

        rerender({ entryKey: "Unit_B" });
        await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    });

    it("does not ask when the entry does not need the dataset", () => {
        const request = vi.fn();
        renderHook(() => useFailingDataset(request, null));
        expect(request).not.toHaveBeenCalled();
    });
});
