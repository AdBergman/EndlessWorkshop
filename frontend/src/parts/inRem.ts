/* In the scripts a size is in px at the usual letter of 16 px, as in the style sheets. With a larger letter in the browser's settings it grows. */

/** For a style: "12.5rem" for 200. */
export const inRem = (px: number) => `${px / 16}rem`;

/** How large the letters are beside the usual ones: 1.5 at 24 px. What a script measures is that many times larger. */
export const letterScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
