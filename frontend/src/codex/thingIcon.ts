import icons from "./thingIcons.json";

const files: Partial<Record<string, string>> = icons;

/**
 * The picture that the game has of a single thing: an ability, a status, a trait, a population, an action. Undefined for those the site
 * has none of. The game file knows its pictures only by numbers, so the names of the files stand in a list here.
 */
export function thingIcon(key: string): string | undefined {
  const file = files[key];
  return file && `/svg/${file}.svg`;
}
