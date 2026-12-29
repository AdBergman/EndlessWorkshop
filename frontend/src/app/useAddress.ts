import { useLocation, useNavigate } from "react-router-dom";

/** Values of the address to set. Empty, null and undefined take a value out of it. */
export type AddressChanges = Record<string, string | null | undefined>;

/** An address with some of its values set. */
export function changed(address: string, changes: AddressChanges): string {
  const [pathname, search] = address.split("?");
  const query = paramsWith(new URLSearchParams(search), changes).toString();
  return query ? `${pathname}?${query}` : pathname;
}

function paramsWith(before: URLSearchParams, changes: AddressChanges): URLSearchParams {
  const params = new URLSearchParams(before);
  for (const [name, value] of Object.entries(changes)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  return params;
}

/**
 * The first filter is a step of the history and the next ones change it, letter by letter too. So one step back takes all of them away, and
 * does not leave the page.
 */
export const filteredStep = (state: unknown) => ({
  replace: (state as { isFiltered?: true } | null)?.isFiltered ?? false,
  state: { ...(state as object | null), isFiltered: true },
});

/** What a reader has opened, filtered and sorted stands in the address, so it can be shared and Back works. */
export function useAddress() {
  const location = useLocation();
  const navigate = useNavigate();
  /** The place on the page, "#era-2", stays as it is unless another one is given. */
  const addressWith = (changes: AddressChanges, place = location.hash) =>
    changed(location.pathname + location.search, changes) + place;

  return {
    params: new URLSearchParams(location.search),
    place: location.hash,
    /** What go() gave to the present step. */
    stepState: location.state as unknown,
    addressWith,
    /** For opening something: a new step, so Back undoes it. */
    go: (changes: AddressChanges, stepState?: unknown, place?: string) =>
      navigate(addressWith(changes, place), { state: stepState }),
    /** For filters and searching in a list. */
    filterBy: (changes: AddressChanges, place?: string) => navigate(addressWith(changes, place), filteredStep(location.state)),
    /** For what changes the look of the page, such as its order: the same step. */
    adjust: (changes: AddressChanges, place?: string) =>
      navigate(addressWith(changes, place), { replace: true, state: location.state }),
    /** The step before, like the button of the browser. */
    back: () => navigate(-1),
  };
}

/** What a panel needs of it. */
export type OpenedAt = Pick<ReturnType<typeof useAddress>, "params" | "go" | "filterBy" | "adjust" | "back" | "stepState">;

/**
 * As useAddress, for what is nobody else's business: it stands in the step and not in the address, which the browser sends to the server
 * with every request. Back and a reload keep it, and a link to the page does not have it.
 */
export function useStep(): OpenedAt {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams((state as { kept?: string } | null)?.kept);
  const here = pathname + search + hash;
  const stateWith = (changes: AddressChanges, stepState: unknown) => ({ ...(stepState as object), kept: paramsWith(params, changes).toString() });
  return {
    params,
    stepState: state as unknown,
    go: (changes, stepState) => navigate(here, { state: stateWith(changes, stepState) }),
    filterBy: (changes) => {
      const step = filteredStep(state);
      return navigate(here, { ...step, state: stateWith(changes, step.state) });
    },
    adjust: (changes) => navigate(here, { replace: true, state: stateWith(changes, state) }),
    back: () => navigate(-1),
  };
}

/** The state of a link to a page that keeps something with useStep: it is chosen there. */
export const stepWith = (changes: AddressChanges) => ({ kept: paramsWith(new URLSearchParams(), changes).toString() });
