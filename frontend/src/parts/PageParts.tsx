import type { ReactNode } from "react";
import { PlaceLink } from "@/app/PlaceLink";
import { SideNav } from "./SideNav";

interface PagePartsProps {
  parts: {
    /** Its place in the address, "#too-many-cities". */
    id: string;
    title: string;
    count?: number;
  }[];
  /** The part that a reader has reached: usePartInView. */
  here?: string;
  className?: string;
}

/** The way to the parts of a page that is read. */
export const PageParts = ({ parts, here, className }: PagePartsProps) => (
  <nav aria-label="On this page" className={className}>
    <ul>
      {parts.map(({ id, title, count }) => (
        <li key={id}>
          <PlaceLink id={id} aria-current={id === here ? "location" : undefined}>
            <span>{title}</span> {count !== undefined && <small>{count}</small>}
          </PlaceLink>
        </li>
      ))}
    </ul>
  </nav>
);

interface PagePartsLineProps extends Omit<PagePartsProps, "className"> {
  /** What else stands in the line, at its end. */
  children?: ReactNode;
}

/** The same for a small window: a line that stays in view, with the part that one reads. The others are behind it. */
export const PagePartsLine = ({ parts, here, children }: PagePartsLineProps) => (
  <SideNav lists={[{ id: "parts", label: parts.find(({ id }) => id === here)?.title, content: <PageParts parts={parts} here={here} /> }]}>
    {children}
  </SideNav>
);
