import { createContext, use, type ButtonHTMLAttributes } from "react";

/** Whether the details of the row around it are open. */
export const RowIsOpen = createContext(false);

/** The name in a row. It opens the details under the row, and closes them. */
export function RowButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button data-opens aria-expanded={use(RowIsOpen)} {...props} />;
}
