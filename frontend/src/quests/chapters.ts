import type { QuestStep, QuestStoryAnswer } from "@/game/questTypes";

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

const withRoads = (steps: QuestStep[]): QuestStep[] => steps.flatMap((step) => [step, ...step.roads.flatMap((road) => withRoads(road.steps))]);

/** All steps of a story, also those after a failure. */
export const flatSteps = ({ steps, afterFailure }: QuestStoryAnswer) => withRoads([...steps, ...afterFailure.flatMap((road) => road.steps)]);
