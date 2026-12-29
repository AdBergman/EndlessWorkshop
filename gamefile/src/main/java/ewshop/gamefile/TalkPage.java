package ewshop.gamefile;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * A page of a talk, in the words of the export.
 *
 * @param key        of its text
 * @param side       where the speaker stands, or the narrator
 * @param onlyWith   what somebody in the same game must play
 * @param otherForms the numbers, from 1, of the pages of which only one is seen
 */
record TalkPage(String key, String side, String kind, @Nullable Speaker speaker, @Nullable List<OnlyFor> onlyFor,
                @Nullable List<OnlyWith> onlyWith, @Nullable Conditions onlyIf, @Nullable List<Integer> otherForms) {

    /** @param dependsOn who it is when the game that is played decides it */
    record Speaker(@Nullable String name, @Nullable String dependsOn) {}

    /** @param absent everybody but this faction */
    record OnlyFor(String faction, Boolean absent) {}

    /**
     * @param absent any faction but this one
     * @param other  the player's own empire does not count
     */
    record OnlyWith(String faction, Boolean absent, Boolean other) {}
}
