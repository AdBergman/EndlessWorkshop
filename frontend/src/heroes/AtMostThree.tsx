import { Hint } from "@/parts/Hint";

/** The inspector has all of them. */
export function AtMostThree({ places }: { places: string[] }) {
  const more = places.slice(3);
  return (
    <>
      {places.slice(0, 3).join(" · ")}
      {more.length > 0 && (
        <Hint content={more.join(" · ")}>
          <span className="muted"> and {more.length} more</span>
        </Hint>
      )}
    </>
  );
}
