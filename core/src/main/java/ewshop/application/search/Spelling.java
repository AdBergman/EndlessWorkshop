package ewshop.application.search;

import java.util.Arrays;

/** Slips of the fingers: a letter too many, one too few, a wrong one, or two that changed places. */
final class Spelling {
    private Spelling() {}

    /**
     * Whether somebody who typed this may have meant the word, or its beginning: the rest may not be typed yet. Three letters are the
     * beginning of too many words, so there the word has to be about as short.
     */
    static boolean isClose(String typed, String word) {
        int allowed = typed.length() < 3 ? 0 : typed.length() < 8 ? 1 : 2;
        boolean canBe = word.length() >= typed.length() - allowed && (typed.length() > 3 || word.length() <= 4);
        return canBe && isWithin(allowed, typed, word.substring(0, Math.min(word.length(), typed.length() + allowed)));
    }

    /** Fills the usual table: at a row and a column stand the slips between the first letters of the one and the first letters of the other. */
    private static boolean isWithin(int allowed, String typed, String word) {
        int[][] slips = new int[typed.length() + 1][word.length() + 1];
        Arrays.setAll(slips[0], column -> column);
        for (int row = 1; row <= typed.length(); row++) {
            slips[row][0] = row;
            for (int column = 1; column <= word.length(); column++) {
                int wrongLetter = typed.charAt(row - 1) == word.charAt(column - 1) ? 0 : 1;
                slips[row][column] = Math.min(slips[row - 1][column - 1] + wrongLetter, Math.min(slips[row - 1][column], slips[row][column - 1]) + 1);
                if (haveChangedPlaces(typed, row, word, column)) {
                    slips[row][column] = Math.min(slips[row][column], slips[row - 2][column - 2] + 1);
                }
            }
            // It only gets worse from here, and for most words that shows after two or three letters.
            if (Arrays.stream(slips[row]).min().orElseThrow() > allowed) {
                return false;
            }
        }
        return true;
    }

    private static boolean haveChangedPlaces(String typed, int row, String word, int column) {
        return row > 1 && column > 1 && typed.charAt(row - 1) == word.charAt(column - 2) && typed.charAt(row - 2) == word.charAt(column - 1);
    }
}
