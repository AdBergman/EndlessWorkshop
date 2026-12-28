import { Answer, Loading } from "@/game/Answer";
import { useAnswer } from "@/game/load";

interface WaitingProps {
  path: string;
  /** What comes: "traits". */
  of: string;
}

/** In place of rows that are on their way. When they cannot be had it says so, with a way to try again. */
export const Waiting = ({ path, of }: WaitingProps) => (
  <Answer key={path} of={of}>
    <OnItsWay path={path} of={of} />
  </Answer>
);

/** Tells the Answer around it when it has failed. */
function OnItsWay({ path, of }: WaitingProps) {
  useAnswer(path);
  return <Loading of={of} />;
}
