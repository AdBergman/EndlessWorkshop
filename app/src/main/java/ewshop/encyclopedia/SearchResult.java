package ewshop.encyclopedia;

import ewshop.core.EffectLine;
import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.codex.Entry;
import ewshop.core.codex.Entry.Cause;
import ewshop.core.codex.Status;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** The title and the description of a page about one thing, as a search shows them. The name stands first, for a phone cuts at the right. */
record SearchResult(String title, String description) {
    static final String GAME = "Endless Legend 2";

    private static final int MOST_LETTERS_OF_A_TITLE = 60;
    private static final int MOST_LETTERS_OF_A_DESCRIPTION = 155;
    /** Several factions have one of the same name. */
    private static final Set<Kind> SHARE_NAMES = Set.of(Kind.IMPROVEMENT, Kind.TECHNOLOGY, Kind.TRAIT);

    static SearchResult of(Entry entry) {
        return new SearchResult(titleOf(entry), descriptionOf(entry));
    }

    /** "Endless Legend 2, version 1.0.258". */
    static String version(GameData game) {
        return GAME + ", version " + game.version().game();
    }

    static String title(String words) {
        return words + " | " + GAME;
    }

    private static String titleOf(Entry entry) {
        String name = entry.ref().name();
        Kind kind = entry.ref().kind();
        if (kind == Kind.TERM) {
            return title(name + " explained");
        }
        String whose = entry.faction().filter(_ -> kind == Kind.UNIT || kind == Kind.HERO || hasANamesake(entry)).map(owner -> owner.name() + " ").orElse("");
        String title = title(name + " · " + whose + (EntryPage.isASkillOfHeroes(entry) ? "Hero Skill" : KindNames.of(kind).one()));
        return kind == Kind.STATUS && title.length() > MOST_LETTERS_OF_A_TITLE ? title(name) : title;
    }

    private static boolean hasANamesake(Entry entry) {
        return SHARE_NAMES.contains(entry.ref().kind())
                && entry.sameName().stream().flatMap(List::stream).anyMatch(other -> other.ref().kind() == entry.ref().kind());
    }

    /** What it does, then who brings it or has it. The tale answers nothing, so it is not here. */
    private static String descriptionOf(Entry entry) {
        String does = entry.effects().filter(_ -> entry.ref().kind() != Kind.TERM).map(SearchResult::sentences)
                .or(() -> entry.text().map(GameWords::plain).map(text -> entry.ref().kind() == Kind.TERM ? firstSentence(text) : text)).orElse("");
        String kind = entry.status().map(status -> kindOf(status) + ": ").orElse("");
        String says = does.isEmpty() ? nothingButItsKind(entry) : kind + withAStop(does);
        String withOthers = says + others(entry);
        return withOthers.length() <= MOST_LETTERS_OF_A_DESCRIPTION ? withOthers : cut(says);
    }

    private static String nothingButItsKind(Entry entry) {
        String faction = entry.faction().map(owner -> " of the faction " + owner.name()).orElse("");
        return entry.ref().name() + " in " + GAME + ": " + EntryWords.kindLine(entry).replace(" ·", ",") + faction + ".";
    }

    private static String kindOf(Status status) {
        return EntryWords.kindOf(status).replace("status", "Status");
    }

    private static String others(Entry entry) {
        String bringing = someOf(entry, entry.broughtBy().stream().flatMap(List::stream).map(Cause::by));
        String having = someOf(entry, entry.whoHas().stream().flatMap(List::stream));
        return !bringing.isEmpty() ? " Brought by " + bringing + "." : having.isEmpty() ? "" : " Who has it: " + having + ".";
    }

    /** "one, two and 6 more", without a skill that is called like its ability. */
    private static String someOf(Entry entry, Stream<Ref> things) {
        List<String> names = things.map(Ref::name).distinct().filter(name -> !name.equals(entry.ref().name())).toList();
        return names.size() <= 3 ? EntryWords.inOneSentence(names, "and")
                : names.get(0) + ", " + names.get(1) + " and " + (names.size() - 2) + " more";
    }

    private static String sentences(List<EffectLine> lines) {
        var sentences = new StringBuilder();
        for (EffectLine line : lines) {
            sentences.append(sentences.isEmpty() ? "" : " ").append(withAStop(GameWords.plain(line)));
        }
        return sentences.toString();
    }

    private static String withAStop(String words) {
        return words.isEmpty() || ".:!?…".indexOf(words.charAt(words.length() - 1)) >= 0 ? words : words + ".";
    }

    static String firstSentence(String text) {
        return text.split("(?<=[.!?…])\\s", 2)[0];
    }

    /** At a word. */
    static String cut(String words) {
        if (words.length() <= MOST_LETTERS_OF_A_DESCRIPTION) {
            return words;
        }
        String start = words.substring(0, MOST_LETTERS_OF_A_DESCRIPTION - 1);
        return start.substring(0, start.lastIndexOf(' ')).replaceFirst("[\\s,;:.]+$", "") + "…";
    }
}
