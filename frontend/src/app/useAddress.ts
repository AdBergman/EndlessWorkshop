import { useLocation, useNavigate } from "react-router-dom";

/** Values of the address to set. Empty, null and undefined take a value out of it. */
export type AddressChanges = Record<string, string | null | undefined>;

/** What a reader has opened, filtered and sorted stands in the address, so it can be shared and Back works. */
export function useAddress() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();

  const addressWith = (changes: AddressChanges) => {
    const params = new URLSearchParams(search);
    for (const [name, value] of Object.entries(changes)) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };

  return {
    params: new URLSearchParams(search),
    /** What go() gave to the present step. */
    stepState: state as unknown,
    addressWith,
    /** For opening something: a new step, so Back undoes it. */
    go: (changes: AddressChanges, stepState?: unknown) => navigate(addressWith(changes), { state: stepState }),
    /** For filters and typing: the same step, so Back does not walk through every letter. */
    adjust: (changes: AddressChanges) => navigate(addressWith(changes), { replace: true, state }),
    /** The step before, like the button of the browser. */
    back: () => navigate(-1),
  };
}
