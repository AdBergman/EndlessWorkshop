import { render } from "@testing-library/react";
import { useEffect, useRef } from "react";
import { useHeldRow } from "./useHeldRow";

/** Forty rows in a box that shows ten, or five where the columns are narrow. jsdom has no layout, so it is told here. */
interface TableProps {
  open?: number;
  columnsWidth: number;
  linked?: boolean;
  /** How high a row is, in wide columns and in narrow ones. */
  heights?: [number, number];
}

function Table({ open, columnsWidth, linked, heights = [10, 20] }: TableProps) {
  const box = useRef<HTMLDivElement>(null);
  const { onPress, onScroll } = useHeldRow(box, columnsWidth);
  const height = heights[columnsWidth < 500 ? 1 : 0];
  const layOut = (row: HTMLTableRowElement | null, index: number) => {
    for (const one of row ? [row, ...row.cells] : []) {
      one.getBoundingClientRect = () => new DOMRect(0, index * height - box.current!.scrollTop, 0, height);
    }
  };
  useEffect(() => {
    // As the table does it for whoever follows a link.
    if (linked) box.current!.scrollTop = 300;
  }, [linked]);
  return (
    <div
      data-testid="box"
      onScroll={onScroll}
      onClickCapture={(event) => onPress(event.target as Element)}
      ref={(element) => {
        box.current = element;
        if (element) Object.defineProperty(element, "clientHeight", { value: 100, configurable: true });
      }}
    >
      <table>
        <tbody>
          {Array.from({ length: 40 }, (_, index) => (
            <tr key={index} aria-current={index === open || undefined} ref={(row) => layOut(row, index)}>
              <td>
                <button data-opens>{index}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const scrolledTo = (view: ReturnType<typeof render>) => view.getByTestId("box").scrollTop;

describe("a table beside a panel", () => {
  it("leaves a link at its row while the columns find their width", () => {
    const view = render(<Table open={32} columnsWidth={900} linked />);
    view.rerender(<Table open={32} columnsWidth={800} linked />);
    expect(scrolledTo(view)).toBe(300);
  });

  it("keeps the open row in its place when the rows get higher", () => {
    const view = render(<Table open={5} columnsWidth={900} />);
    view.rerender(<Table open={5} columnsWidth={800} />);
    view.rerender(<Table open={5} columnsWidth={400} />);
    // It was 50 under the edge and would be at 100 now.
    expect(scrolledTo(view)).toBe(50);
  });

  it("keeps the row that is pressed, not the one that was open", () => {
    const view = render(<Table open={2} columnsWidth={900} />);
    view.getByRole("button", { name: "4" }).click();
    view.rerender(<Table open={4} columnsWidth={400} />);
    // It was 40 under the edge and would be at 80 now. The other one would have moved by 20.
    expect(scrolledTo(view)).toBe(40);
  });

  it("does not let the row wander off when the panel comes and goes many times", () => {
    const heights: [number, number] = [10, 20.5];
    const view = render(<Table columnsWidth={900} heights={heights} />);
    const box = view.getByTestId("box");
    // A browser scrolls by whole pixels, and says that it did.
    let scrolled = 0;
    Object.defineProperty(box, "scrollTop", {
      get: () => scrolled,
      set: (wanted: number) => {
        scrolled = Math.round(wanted);
        box.dispatchEvent(new Event("scroll", { bubbles: true }));
      },
    });
    view.getByRole("button", { name: "9" }).click();
    for (let times = 0; times < 20; times++) {
      view.rerender(<Table open={9} columnsWidth={400} heights={heights} />);
      view.rerender(<Table open={9} columnsWidth={400} heights={heights} />);
      view.rerender(<Table columnsWidth={900} heights={heights} />);
      view.rerender(<Table columnsWidth={900} heights={heights} />);
    }
    expect(Math.abs(scrolled)).toBeLessThanOrEqual(1);
  });

  it("keeps the first row in view in its place when the open one is far away", () => {
    const view = render(<Table open={0} columnsWidth={900} />);
    const box = view.getByTestId("box");
    box.scrollTop = 200;
    box.dispatchEvent(new Event("scroll", { bubbles: true }));
    view.rerender(<Table columnsWidth={400} />);
    expect(scrolledTo(view)).toBe(400);
  });

  it("does not take a row under the head of the table for one in view", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ scrollPaddingTop: "20px" } as CSSStyleDeclaration);
    const view = render(<Table open={0} columnsWidth={900} />);
    const box = view.getByTestId("box");
    box.scrollTop = 200;
    box.dispatchEvent(new Event("scroll", { bubbles: true }));
    view.rerender(<Table columnsWidth={400} />);
    // Row 22 is the first below the head, and stays 20 under the edge.
    expect(scrolledTo(view)).toBe(420);
    vi.restoreAllMocks();
  });
});
