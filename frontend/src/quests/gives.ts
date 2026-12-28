import type { Outcome, Outcomes, QuestAnswerOption } from "@/game/questTypes";
import { inOneWord } from "./words";

/** What an answer brings, for each task if it depends on that. */
export const givesOf = ({ gives, tasks }: QuestAnswerOption): Outcomes[] =>
  gives ? [gives] : tasks.map(({ gives }) => gives ?? { shown: [], notShown: [] });

/** The same without those that bring the same. Whether the game shows it is no difference in what one gets. */
function variantsOf(answer: QuestAnswerOption): Outcomes[] {
  const sameFor = ({ shown, notShown }: Outcomes) => [...shown, ...notShown].map(inOneWord).sort().join();
  return [...new Map(givesOf(answer).map((gives) => [sameFor(gives), gives])).values()];
}

/** What is left of some outcomes without others. One that comes twice is only taken away as often as it stands there. */
function without(outcomes: Outcome[], taken: Outcome[]): Outcome[] {
  const left = taken.map(inOneWord);
  return outcomes.filter((outcome) => {
    const place = left.indexOf(inOneWord(outcome));
    if (place >= 0) left.splice(place, 1);
    return place < 0;
  });
}

/** What all answers of a step bring alike, whatever the task is, and what each of them brings besides. */
export function alikeInAll(answers: QuestAnswerOption[]): { always: Outcomes; besides: Outcomes[][] } {
  const variants = answers.map(variantsOf);
  const [first, ...others] = variants.flat();
  const inAll = (part: keyof Outcomes) =>
    // With only one there is nothing to compare it with, and it stands in its row.
    others.length === 0 ? [] : others.reduce((alike, other) => without(alike, without(alike, other[part])), first[part]);
  const always = { shown: inAll("shown"), notShown: inAll("notShown") };
  return {
    always,
    besides: variants.map((ofAnswer) =>
      ofAnswer.map(({ shown, notShown }) => ({ shown: without(shown, always.shown), notShown: without(notShown, always.notShown) })),
    ),
  };
}

export const isEmpty = ({ shown, notShown }: Outcomes) => shown.length + notShown.length === 0;
