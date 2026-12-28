import { Fragment } from "react";

/** A key of the game. In a narrow place it goes on in the next line after an underscore, and not inside a word. */
export const Key = ({ of }: { of: string }) =>
  of.split("_").map((word, index) => (
    <Fragment key={index}>
      {index > 0 && (
        <>
          _<wbr />
        </>
      )}
      {word}
    </Fragment>
  ));
