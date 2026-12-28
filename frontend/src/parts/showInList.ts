/** Brings the name of what is open into view in the list beside a page. The page itself stays where it is. */
export function showInList(link: HTMLElement | null) {
  const box = link?.closest<HTMLElement>("aside, section");
  if (!link || !box) return;
  const [name, view] = [link.getBoundingClientRect(), box.getBoundingClientRect()];
  const top = parseFloat(getComputedStyle(link).scrollMarginTop) || 0;
  if (name.top < view.top + top || name.bottom > view.bottom) box.scrollTop += name.top - view.top - view.height / 2;
}
