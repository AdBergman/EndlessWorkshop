export const searchBoxId = "search-box";

/** For a button that is gone after its click: the keyboard goes on at the search, and not at the top of the page. */
export const focusSearch = () => document.getElementById(searchBoxId)?.focus();
