import { thenToCount } from "@/parts/thenToCount";
import { AbilityName } from "./AbilityName";
import type { FoundIn, SearchResult } from "./sentences";
import type { Ref } from "./types";
import styles from "./SearchNotes.module.css";

interface SearchNotesProps {
  result: SearchResult<unknown>;
  /** What is searched first, in words that go after "not": "in Tahuks by Era 4". */
  inside: string;
  /** All that is searched: "units". */
  all: string;
  onShowMore: () => void;
  /** Shows only what has this class or ability. Without it nothing is said about where the words were found. */
  onNarrow?: (ref: Ref) => void;
}

/** Under the filters: what a search found outside them, what it did not find, and where the game says it. */
export function SearchNotes({ result, inside, all, onShowMore, onNarrow }: SearchNotesProps) {
  const { onlyOutside, notFound, more, foundIn } = result;
  const places = onNarrow && foundIn.length > 0 && (
    <p>
      Found in: <Places places={foundIn.slice(0, 6)} onNarrow={onNarrow} />
    </p>
  );
  if (onlyOutside.length + notFound.length + more === 0 && !places) return null;
  return (
    <div className={styles.notes}>
      {onlyOutside.length > 0 && (
        <p role="status">
          <strong>{onlyOutside.join(", ")}</strong>: not {inside}, shown from all {all}
        </p>
      )}
      {notFound.length > 0 && (
        <p role="status">
          <strong>{notFound.join(", ")}</strong>: nothing found here
        </p>
      )}
      {places}
      {more > 0 && (
        <p>
          {more} more outside these filters:{" "}
          <button aria-label={`Show the ${more} outside these filters`} onClick={() => thenToCount(onShowMore)}>
            show
          </button>
        </p>
      )}
    </div>
  );
}

function Places({ places, onNarrow }: { places: FoundIn[]; onNarrow: (ref: Ref) => void }) {
  return places.map(({ ref, lines, count }, index) => (
    <span key={ref.key}>
      {index > 0 && " · "}
      {/* Only the sentences with the words of the search. */}
      <AbilityName ability={ref} effects={lines} never={undefined}>
        <button onClick={() => onNarrow(ref)}>
          {ref.name} ({count})
        </button>
      </AbilityName>
    </span>
  ));
}
