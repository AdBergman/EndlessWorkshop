import { act, render, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { useAddress, useStep } from "./useAddress";

const openAt = (address: string) =>
  renderHook(() => useAddress(), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>,
  }).result;

describe("the address of a page", () => {
  it("takes empty values out", () => {
    const address = openAt("/units?q=a&era=2");
    expect(address.current.addressWith({ q: "", era: null, tier: "1" })).toBe("/units?tier=1");
  });
});

describe("what stands in a step and not in the address", () => {
  it("is kept by Back, and what the panel says of the way back with it", () => {
    let there: { step: ReturnType<typeof useStep>; location: ReturnType<typeof useLocation> };
    const Reader = () => {
      there = { step: useStep(), location: useLocation() };
      return null;
    };
    render(
      <MemoryRouter initialEntries={["/summary?view=cities#here"]}>
        <Reader />
      </MemoryRouter>,
    );
    act(() => there.step.adjust({ q: "Oddhaven", sort: "name" }));
    act(() => there.step.go({ open: "7", sort: null }, { hasOneBefore: true }));
    expect(Object.fromEntries(there!.step.params)).toEqual({ q: "Oddhaven", open: "7" });
    expect(there!.step.stepState).toMatchObject({ hasOneBefore: true });
    act(() => there.step.adjust({ q: "" }));
    expect(there!.step.stepState).toMatchObject({ hasOneBefore: true });
    const { pathname, search, hash } = there!.location;
    expect(pathname + search + hash).toBe("/summary?view=cities#here");
    act(() => there.step.back());
    expect(Object.fromEntries(there!.step.params)).toEqual({ q: "Oddhaven", sort: "name" });
  });
});
