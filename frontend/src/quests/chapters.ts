import type { Outcome, QuestPlace, QuestRoad, QuestStep, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { givesOf } from "./gives";
import { inOneWord } from "./words";

/** What stands over the first step of a chapter on the map. */
export interface ChapterHead {
  /** The place on the page: "chapter-4". On a second road "chapter-4-2". */
  id: string;
  number: number;
  name: string;
  /** The words on the buttons that lead onto its road, if the road begins with it. */
  after: string[];
  place: QuestPlace;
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
 */
export function chaptersOf(steps: QuestStep[]): Chapter[] {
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
      for (const road of step.roads) walk(road.steps, current);
    }
  };
  walk(steps);
  return chapters;
}

/** The headings of all chapters in the order of reading, by the quest that they stand over. `place` is what their places begin with. */
export function headsOf(steps: QuestStep[], place = "chapter"): Map<string, ChapterHead> {
  const seen = new Map<number, number>();
  return new Map(
    chaptersOf(steps).map(({ number, name, after, steps: [first] }) => {
      const times = (seen.get(number) ?? 0) + 1;
      seen.set(number, times);
      return [first.quest.key, { id: `${place}-${number}${times > 1 ? `-${times}` : ""}`, number, name, after, place: first.place }];
    }),
  );
}

/** These steps and all on the roads that part from them. */
export const withRoads = (steps: QuestStep[]): QuestStep[] => steps.flatMap((step) => [step, ...step.roads.flatMap((road) => withRoads(road.steps))]);

/**
 * What a road brings at its end, once for each ending, for roads that never meet: who takes one ending does not get the others.
 * Nothing where all roads end alike, or where the end is the first step: that stands right below.
 */
export function endingsOf(road: QuestRoad, others: QuestRoad[]): Outcome[][] {
  const inWords = (outcomes: Outcome[]) => outcomes.map(inOneWord).sort().join();
  const ofRoad = ({ steps }: QuestRoad) =>
    endsOf(steps)
      .flatMap(({ answers }) => answers.flatMap(givesOf))
      // When it comes makes no difference here.
      .map(({ shown }) => shown.map((outcome) => ({ ...outcome, atStart: undefined })));
  const allOf = (road: QuestRoad) => new Map(ofRoad(road).map((outcomes) => [inWords(outcomes), outcomes]));
  if (endsOf(road.steps).every(({ quest }) => quest.key === road.steps[0].quest.key)) return [];
  const own = allOf(road);
  const isAlike = (other: QuestRoad) => [...allOf(other).keys()].sort().join() === [...own.keys()].sort().join();
  return others.every(isAlike) ? [] : [...own.values()];
}

/** The last steps of a road, one for each that it parts into. */
function endsOf(steps: QuestStep[]): QuestStep[] {
  const last = steps.at(-1);
  if (!last) return [];
  return last.roads.length > 0 ? last.roads.flatMap((road) => endsOf(road.steps)) : [last];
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
