interface SaysNothingProps {
  /** The game marks its text as not finished, and nobody can say whether it is true. */
  onlyADraft?: true;
}

/** Where the words of the game about a thing would stand. */
export const SaysNothing = ({ onlyADraft }: SaysNothingProps) => (
  <p className="muted">{onlyADraft ? "Not known: the game's own text is a draft." : "The game says nothing about it."}</p>
);
