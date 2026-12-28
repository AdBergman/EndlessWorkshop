import { render } from "@testing-library/react";
import { useEffect, useRef } from "react";
import { useHeldRow } from "./useHeldRow";

/** Forty rows in a box that shows ten, or five where the columns are narrow. jsdom has no layout, so it is told here. */
function Table({ open, columnsWidth, linked }: { open?: number; columnsWidth: number; linked?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const { onScroll } = useHeldRow(box, columnsWidth);
  const height = columnsWidth < 500 ? 20 : 10;
  const layOut = (row: HTMLTableRowElement | null, index: number) => {
    if (row) row.getBoundingClientRect = () => new DOMRect(0, index * height - box.current!.scrollTop, 0, height);
  };
  useEffect(() => {
    // As the table does it for whoever follows a link.
    if (linked) box.current!.scrollTop = 300;
  }, [linked]);
  return (
    <div
      data-testid="box"
      onScroll={onScroll}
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

  it("keeps the first row in view in its place when the open one is far away", () => {
    const view = render(<Table open={0} columnsWidth={900} />);
    const box = view.getByTestId("box");
    box.scrollTop = 200;
    box.dispatchEvent(new Event("scroll", { bubbles: true }));
    view.rerender(<Table columnsWidth={400} />);
    expect(scrolledTo(view)).toBe(400);
  });
});
