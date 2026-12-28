import type { ReactNode } from "react";

/** One after the other: "Build Bridge · Build Hydropump". Without what is empty. */
export const Dotted = ({ parts }: { parts: ReactNode[] }) =>
  parts.filter(Boolean).map((part, index) => (
    <span key={index}>
      {index > 0 && <span className="muted"> · </span>}
      {part}
    </span>
  ));
