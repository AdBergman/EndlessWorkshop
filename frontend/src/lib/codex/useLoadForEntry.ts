import { useEffect, useRef } from "react";

type LoadState = {
    loaded: boolean;
    loading: boolean;
    load: () => Promise<void>;
};

/**
 * Loads a dataset an entry needs, once per entry. A failed request leaves the dataset
 * neither loaded nor loading, so asking again whenever that is true would never stop.
 */
export function useLoadForEntry(requestKey: string | null, { loaded, loading, load }: LoadState) {
    const requestedKeyRef = useRef<string | null>(null);

    useEffect(() => {
        if (!requestKey || loaded || loading || requestedKeyRef.current === requestKey) return;

        requestedKeyRef.current = requestKey;
        void load();
    }, [load, loaded, loading, requestKey]);
}
