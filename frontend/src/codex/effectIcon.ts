import icons from "./effectIcons.json";

const files: Partial<Record<string, string>> = icons;

/**
 * The picture of an ability or a status. Undefined for those the site has none of. The game file knows its pictures only by numbers, so
 * the names of the files stand in a list here.
 */
export function effectIcon(key: string): string | undefined {
  const file = files[key];
  return file && `/svg/${file}.svg`;
}
