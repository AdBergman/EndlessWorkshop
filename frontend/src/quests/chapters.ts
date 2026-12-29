import type { Outcome, Outcomes, QuestAnswerOption, QuestRoad, QuestStep, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { givesOf, sameFor } from "./gives";
import { endInWords } from "./tasks";

/** What stands over the first step of a chapter on the map. */
export interface ChapterHead {
  /** The place on the page: "chapter-4". On a second road "chapter-4-2". */
  id: string;
  number: number;
  name: string;
  /** The words on the buttons that lead onto its road, if the road begins with it. */
  after: string[];
}

/** Steps with the same chapter and name that follow each other. */
export interface Chapter {
  number: number;
  name: string;
  /** The words on the buttons that lead onto its road, if the road begins with it. */
  after: string[];
  steps: QuestStep[];
}

/**
 * The chapters of a story in the order of reading, one road after the other. Steps on a road that parts inside of a
 * chapter stand with that chapter.
 * @param withHeads for a page that has the roads below each other: one that goes on into another chapter begins with a heading of its own
 */
export function chaptersOf(steps: QuestStep[], withHeads = false): Chapter[] {
  const chapters: Chapter[] = [];
  const walk = (steps: QuestStep[], before?: Chapter) => {
    let current = before;
    for (const step of steps) {
      const { quest, place } = step;
      if (current?.number !== place.chapter || current.name !== quest.name) {
        const isNewRoad = place.after.join() !== (current?.steps[0].place.after ?? []).join();
        current = { number: place.chapter, name: quest.name, after: isNewRoad ? place.after : [], steps: [] };
        chapters.push(current);
      }
      current.steps.push(step);
      for (const road of step.roads) {
        const goesOn = road.steps.some((one) => one.place.chapter !== place.chapter);
        walk(road.steps, withHeads && goesOn ? undefined : current);
      }
    }
  };
  walk(steps);
  return chapters;
}

/** The headings of all chapters in the order of reading, by the quest that they stand over. `place` is what their places begin with. */
export function headsOf(steps: QuestStep[], place = "chapter"): Map<string, ChapterHead> {
  const seen = new Map<number, number>();
  return new Map(
    chaptersOf(steps, true).map(({ number, name, after, steps: [first] }) => {
      const times = (seen.get(number) ?? 0) + 1;
      seen.set(number, times);
      return [first.quest.key, { id: `${place}-${number}${times > 1 ? `-${times}` : ""}`, number, name, after }];
    }),
  );
}

/** These steps and all on the roads that part from them. */
export const withRoads = (steps: QuestStep[]): QuestStep[] => steps.flatMap((step) => [step, ...step.roads.flatMap((road) => withRoads(road.steps))]);

/**
 * What a road brings at its end, once for each ending, for roads that never meet: who takes one ending does not get the others.
 * Nothing where all roads end alike, or where the end is the first step: that stands right below.
 */
export function endingsOf(road: QuestRoad, others: QuestRoad[]): Outcomes[] {
  const allOf = ({ steps }: QuestRoad) => Object.groupBy(endsOf(steps).flatMap(({ answers }) => answers.flatMap(keptOf)), sameFor);
  if (endsOf(road.steps).every(({ quest }) => quest.key === road.steps[0].quest.key)) return [];
  const own = allOf(road);
  const isAlike = (other: QuestRoad) => Object.keys(allOf(other)).sort().join() === Object.keys(own).sort().join();
  return others.every(isAlike) ? [] : Object.values(own).flatMap((alike) => alike?.[0] ?? []);
}

/** What one still has when the quest is over, for each task if it depends on that. */
const keptOf = (answer: QuestAnswerOption): Outcomes[] =>
  givesOf(answer).map(({ shown, notShown, tasks = answer.tasks }) => {
    const paid = tasks.flatMap(({ price }) => price.flatMap(({ of }) => of?.key ?? []));
    const isKept = ({ atStart, things }: Outcome) => !atStart || !things.some(({ key }) => paid.includes(key));
    // When it comes makes no difference here.
    const kept = (outcomes: Outcome[]) => outcomes.filter(isKept).map((outcome) => ({ ...outcome, atStart: undefined }));
    return { shown: kept(shown), notShown: kept(notShown) };
  });

/** The last steps of a road, one for each that it parts into. */
function endsOf(steps: QuestStep[]): QuestStep[] {
  const last = steps.at(-1);
  if (!last) return [];
  return last.roads.length > 0 ? last.roads.flatMap((road) => endsOf(road.steps)) : [last];
}

/** Where the story can end on this road while others go on: "in chapter 5, step 2 with “Impose”, if the game has less than 3 major empires". */
export function earlyEndsOf({ steps }: QuestRoad): string[] {
  const last = endsOf(steps);
  return withRoads(steps).filter((step) => !last.includes(step)).flatMap(({ place, answers }) =>
    answers.flatMap(({ word, tasks }) => {
      const ends = endInWords(tasks);
      if (ends === undefined) return [];
      const condition = ends && `, ${ends[0].toLowerCase()}${ends.slice(1)}`;
      return `in chapter ${place.chapter}, step ${place.step}${word ? ` with “${word}”` : ""}${condition}`;
    }),
  );
}

/** Whether one chooses a stance in it. */
const asksForStance = ({ answers }: Pick<QuestStep, "answers">) =>
  answers.filter(({ gives }) => gives?.shown.some(({ sort }) => sort === "stance")).length > 1;

/** The next step after this one where everybody chooses a stance again. */
export function nextStanceChoice(story: QuestStoryAnswer, quest: Pick<QuestStep, "answers"> & { ref: Ref }): QuestStep | undefined {
  if (!asksForStance(quest)) return undefined;
  const steps = withRoads(story.steps);
  const here = steps.findIndex((step) => step.quest.key === quest.ref.key);
  return here < 0 ? undefined : steps.slice(here + 1).find((step) => step.place.after.length === 0 && asksForStance(step));
}

/** All steps of a story, also those after a failure. */
export const flatSteps = ({ steps, afterFailure }: QuestStoryAnswer) => withRoads([...steps, ...afterFailure.flatMap((road) => road.steps)]);
