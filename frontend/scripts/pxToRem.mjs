// The style sheets say px, at the usual letter of 16 px. The browser gets rem, so with a larger letter in its settings everything grows with
// it: words, buttons, columns, and the widths of window and table at which a page is laid out in another way. Lines of up to 3 px stay as fine
// as they are, and so does what says PX in capitals, such as the words in a chart that is made larger as a whole.

export const inRem = (css) =>
  css.replace(/(\d*\.?\d+)px\b/g, (whole, px) => (Number(px) <= 3 ? whole : `${px / 16}rem`.replace(/^0\./, ".")));

export const pxToRem = {
  postcssPlugin: "px-to-rem",
  OnceExit(sheet) {
    sheet.walkDecls((one) => void (one.value = inRem(one.value)));
    sheet.walkAtRules(/^(media|container)$/, (one) => void (one.params = inRem(one.params)));
  },
};
