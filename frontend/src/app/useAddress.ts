import { useLocation, useNavigate, type Location, type NavigateOptions } from "react-router-dom";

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

/**
 * Where the last step from a location leads. React draws the new location a moment later, and a second press before that
 * must build on the first one and not on what is still on the screen.
 */
const next = new WeakMap<Location, string>();

/** What a reader has opened, filtered and sorted stands in the address, so it can be shared and Back works. */
export function useAddress() {
  const location = useLocation();
  const navigate = useNavigate();
  const address = () => next.get(location) ?? location.pathname + location.search;
  const addressWith = (changes: AddressChanges) => changed(address(), changes);
  const step = (changes: AddressChanges, options: NavigateOptions) => {
    next.set(location, addressWith(changes));
    return navigate(address(), options);
  };

  return {
    params: new URLSearchParams(address().split("?")[1]),
    /** What go() gave to the present step. */
    stepState: location.state as unknown,
    addressWith,
    /** For opening something: a new step, so Back undoes it. */
    go: (changes: AddressChanges, stepState?: unknown) => step(changes, { state: stepState }),
    /** For filters and typing: the same step, so Back does not walk through every letter. */
    adjust: (changes: AddressChanges) => step(changes, { replace: true, state: location.state }),
    /** The step before, like the button of the browser. */
    back: () => navigate(-1),
  };
}
