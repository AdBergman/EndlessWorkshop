package ewshop.application.heading;

/** What a page is called outside of itself: in the tab of a browser, in the results of a search, and where somebody shares its link. */
public record Heading(String title, String description) {
    public static final String GAME = "Endless Legend 2";
    /** A search shows no more of a description. */
    public static final int MOST_LETTERS = 155;

    /** @param name what the page is about, first: a tab and a phone cut at the right */
    public static Heading of(String name, String description) {
        return new Heading(titled(name), cut(description));
    }

    public static String titled(String words) {
        return words + " | " + GAME;
    }

    /** At a word. */
    public static String cut(String words) {
        if (words.length() <= MOST_LETTERS) {
            return words;
        }
        String start = words.substring(0, MOST_LETTERS - 1);
        return start.substring(0, start.lastIndexOf(' ')).replaceFirst("[\\s,;:.]+$", "") + "…";
    }
}
