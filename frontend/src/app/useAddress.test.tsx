import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useAddress } from "./useAddress";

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
