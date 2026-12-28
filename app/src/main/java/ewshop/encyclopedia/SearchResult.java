package ewshop.encyclopedia;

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
    private static final Set<Kind> SHARE_NAMES = Set.of(Kind.FACTION_ACTION, Kind.IMPROVEMENT, Kind.TECHNOLOGY, Kind.TRAIT);

    static SearchResult of(Entry entry, Facts facts) {
        return new SearchResult(titleOf(entry, facts), facts.description().isEmpty() ? descriptionOf(entry) : asManyAsFit(facts.description()));
    }

    /** "Endless Legend 2, version 1.0.258". */
    static String version(GameData game) {
        return GAME + ", version " + game.version().game();
    }

    static String title(String words) {
        return words + " | " + GAME;
    }

    private static String titleOf(Entry entry, Facts facts) {
        String name = entry.ref().name();
        Kind kind = entry.ref().kind();
        if (kind == Kind.TERM) {
            return title(name + " explained");
        }
        String whose = entry.faction().filter(_ -> kind == Kind.UNIT || kind == Kind.HERO || hasANamesake(entry)).map(owner -> owner.name() + " ").orElse("");
        String what = EntryPage.isASkillOfHeroes(entry) ? "Hero Skill" : facts.kind().orElse(KindNames.of(kind).one());
        String title = title(name + " · " + whose + what);
        return kind == Kind.STATUS && title.length() > MOST_LETTERS_OF_A_TITLE ? title(name) : title;
    }

    private static boolean hasANamesake(Entry entry) {
        return SHARE_NAMES.contains(entry.ref().kind())
                && entry.sameName().stream().flatMap(List::stream).anyMatch(other -> other.ref().kind() == entry.ref().kind());
    }

    /** What it does, then who brings it or has it. The tale answers nothing, so it is not here. */
    private static String descriptionOf(Entry entry) {
        String does = entry.effects().filter(_ -> entry.ref().kind() != Kind.TERM).map(GameWords::sentences)
                .or(() -> entry.text().map(GameWords::plain).map(text -> entry.ref().kind() == Kind.TERM ? firstSentence(text) : text)).orElse("");
        String kind = entry.status().map(status -> kindOf(status) + ": ").orElse("");
        String says = does.isEmpty() ? nothingButItsKind(entry) : kind + GameWords.withAStop(does);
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
        List<Ref> bringing = calledOtherwise(entry, entry.broughtBy().stream().flatMap(List::stream).map(Cause::by));
        List<Ref> having = calledOtherwise(entry, entry.whoHas().stream().flatMap(List::stream));
        return !bringing.isEmpty() ? " " + others(EntryWords.broughtBy(entry.ref().kind()), bringing)
                : having.isEmpty() ? "" : " " + others("Who has it:", having);
    }

    /** A skill has the name of its ability, and a trait often that of its technology. */
    private static List<Ref> calledOtherwise(Entry entry, Stream<Ref> things) {
        return things.filter(thing -> !thing.name().equals(entry.ref().name())).toList();
    }

    /** "Brought by one, two and 6 more." */
    static String others(String how, List<Ref> things) {
        return how + " " + EntryWords.aFew(things.stream().map(Ref::name).distinct().toList()) + ".";
    }

    SearchResult beginningWith(String words) {
        return new SearchResult(title, cut(words + " " + description));
    }

    static String firstSentence(String text) {
        return sentencesOf(text).findFirst().orElse("");
    }

    static Stream<String> sentencesOf(String text) {
        return Stream.of(text.split("(?<=[.!?…])\\s+"));
    }

    /** Whole sentences. Only the first is cut when it is too long. */
    private static String asManyAsFit(List<String> sentences) {
        String words = cut(sentences.getFirst());
        for (String sentence : sentences.subList(1, sentences.size())) {
            if (words.length() + 1 + sentence.length() <= MOST_LETTERS_OF_A_DESCRIPTION) {
                words += " " + sentence;
            }
        }
        return words;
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
