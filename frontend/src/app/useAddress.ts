import { useLocation, useNavigate } from "react-router-dom";

/** Values of the address to set. Empty, null and undefined take a value out of it. */
export type AddressChanges = Record<string, string | null | undefined>;

/** An address with some of its values set. */
export function changed(address: string, changes: AddressChanges): string {
  const [pathname, search] = address.split("?");
  const params = new URLSearchParams(search);
  for (const [name, value] of Object.entries(changes)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** What a reader has opened, filtered and sorted stands in the address, so it can be shared and Back works. */
export function useAddress() {
  const location = useLocation();
  const navigate = useNavigate();
  const addressWith = (changes: AddressChanges) => changed(location.pathname + location.search, changes);

  return {
    params: new URLSearchParams(location.search),
    /** What go() gave to the present step. */
    stepState: location.state as unknown,
    addressWith,
    /** For opening something: a new step, so Back undoes it. */
    go: (changes: AddressChanges, stepState?: unknown) => navigate(addressWith(changes), { state: stepState }),
    /** For filters and typing: the same step, so Back does not walk through every letter. */
    adjust: (changes: AddressChanges) =>
      navigate(addressWith(changes), { replace: true, state: location.state }),
    /** The step before, like the button of the browser. */
    back: () => navigate(-1),
  };
}
