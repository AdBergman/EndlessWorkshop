package ewshop.seo;

import ewshop.application.codex.Entry;
import ewshop.application.codex.Entry.Cause;
import ewshop.application.codex.Owner;
import ewshop.application.heading.Heading;
import ewshop.application.heading.KindNames;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.InWords;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.Status;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.joining;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** The title and the description of a page about one thing, as a search shows them. The name stands first, for a phone cuts at the right. */
record SearchResult(String title, String description) {
    private static final int MOST_LETTERS_OF_A_TITLE = 60;
    /** Several factions have one of the same name. */
    private static final Set<Kind> SHARE_NAMES = Set.of(Kind.FACTION_ACTION, Kind.IMPROVEMENT, Kind.TECHNOLOGY, Kind.TRAIT);
    private static final Set<Kind> EXPLAINED_BY_A_WORD = Set.of(Kind.DISTRICT, Kind.STATUS);

    static SearchResult of(Entry entry, Facts facts) {
        return new SearchResult(titleOf(entry, facts), facts.description().isEmpty() ? descriptionOf(entry) : asManyAsFit(facts.description()));
    }

    /** "Endless Legend 2, version 1.0.258". */
    static String version(GameData game) {
        return Heading.GAME + ", version " + game.version().game();
    }

    private static String titleOf(Entry entry, Facts facts) {
        String name = entry.ref().name();
        Kind kind = entry.ref().kind();
        if (kind == Kind.TERM) {
            return Heading.titled(name + " explained");
        }
        String whose = entry.faction().filter(_ -> kind == Kind.UNIT || kind == Kind.HERO || hasANamesake(entry)).map(owner -> owner.name() + " ").orElse("");
        String what = EntryPage.isASkillOfHeroes(entry) ? "Hero Skill" : facts.kind().orElse(KindNames.of(kind).one());
        String title = Heading.titled(name + " · " + whose + what);
        return kind == Kind.STATUS && title.length() > MOST_LETTERS_OF_A_TITLE ? Heading.titled(name) : title;
    }

    private static boolean hasANamesake(Entry entry) {
        return SHARE_NAMES.contains(entry.ref().kind())
                && entry.sameName().stream().flatMap(List::stream).anyMatch(other -> other.ref().kind() == entry.ref().kind());
    }

    /** What it does, then who brings it or has it. The tale answers nothing, so it is not here. */
    private static String descriptionOf(Entry entry) {
        String does = entry.ref().kind() == Kind.TERM ? entry.text().map(GameWords::plain).map(SearchResult::firstSentence).orElse("") : whatItDoes(entry);
        String kind = entry.status().map(status -> kindOf(status) + ": ").orElse("");
        String says = does.isEmpty() ? nothingButItsKind(entry) : kind + GameWords.withAStop(does);
        // A long text of a status must not push its numbers out.
        Stream<String> onlyLines = entry.status().flatMap(_ -> entry.effects()).filter(lines -> lines.stream().noneMatch(GameWords::isAFormula))
                .map(GameWords::sentences).map(lines -> kind + lines).stream();
        return Stream.concat(Stream.of(says), onlyLines).flatMap(words -> Stream.of(words + others(entry), words))
                .filter(words -> words.length() <= Heading.MOST_LETTERS).findFirst().orElseGet(() -> Heading.cut(says));
    }

    /**
     * In words that somebody understands who has only read the name. A formula is none of them. Mostly the game says the same in plain words
     * somewhere else: about its word of the same name, or in a trait that every empire has.
     */
    static String whatItDoes(Entry entry) {
        List<EffectLine> all = entry.effects().orElse(List.of());
        List<EffectLine> readable = all.stream().filter(not(GameWords::isAFormula)).toList();
        String lines = GameWords.sentences(readable);
        Optional<String> text = entry.text().map(GameWords::plain).map(GameWords::withAStop).filter(says -> !says.equals(lines));
        boolean isUnclear = readable.size() < all.size() || lines.isEmpty() && text.isEmpty();
        // The name of a status is a state, and its text says which.
        Optional<String> ownText = text.filter(_ -> lines.isEmpty() || entry.status().isPresent());
        String start = Optional.of(entry).filter(_ -> isUnclear).flatMap(SearchResult::inPlainWords).or(() -> ownText).orElse("");
        return (start + " " + lines).strip();
    }

    private static Optional<String> inPlainWords(Entry entry) {
        Optional<String> aboutTheWord = Optional.of(entry).filter(one -> EXPLAINED_BY_A_WORD.contains(one.ref().kind()))
                .flatMap(one -> saysOfTheSameName(one, Kind.TERM)).map(SearchResult::firstSentence);
        // "… on Communal Habitation Districts" is this one.
        return aboutTheWord.or(() -> Optional.of(entry).filter(one -> one.ref().kind() == Kind.DISTRICT)
                .flatMap(one -> saysOfTheSameName(one, Kind.TRAIT)).map(says -> GameWords.withAStop(says.replaceFirst(" on .*", ""))));
    }

    private static Optional<String> saysOfTheSameName(Entry entry, Kind kind) {
        return entry.sameName().stream().flatMap(List::stream).filter(other -> other.ref().kind() == kind && other.faction().isEmpty())
                .flatMap(other -> other.says().stream()).map(GameWords::sentences).findFirst();
    }

    private static String nothingButItsKind(Entry entry) {
        String faction = entry.faction().map(owner -> " of the faction " + owner.name()).orElse("");
        return entry.ref().name() + " in " + Heading.GAME + ": " + EntryWords.kindLine(entry).replace(" ·", ",") + faction + ".";
    }

    private static String kindOf(Status status) {
        return KindNames.of(status).replace("status", "Status");
    }

    static String others(Entry entry) {
        List<Ref> bringing = calledOtherwise(entry, entry.broughtBy().stream().flatMap(List::stream).map(Cause::by));
        List<Ref> having = calledOtherwise(entry, entry.whoHas().stream().flatMap(List::stream).map(Owner::ref));
        return !bringing.isEmpty() ? " " + others(EntryWords.broughtBy(entry.ref().kind()), bringing)
                : having.isEmpty() ? withoutAPage(entry) : " " + others("Owners:", having);
    }

    private static String withoutAPage(Entry entry) {
        return entry.council().stream().flatMap(people -> EntryWords.withoutAPage(people).stream()).map(words -> " " + words.plain()).collect(joining());
    }

    /** A skill has the name of its ability, and a trait often that of its technology. */
    private static List<Ref> calledOtherwise(Entry entry, Stream<Ref> things) {
        return things.filter(thing -> !thing.name().equals(entry.ref().name())).toList();
    }

    /** "Brought by one, two and 6 more." */
    static String others(String how, List<Ref> things) {
        return how + " " + InWords.aFew(things.stream().map(Ref::name).distinct().toList()) + ".";
    }

    /** A heading that both begin with, "When using this Active Skill:", stands there once. */
    SearchResult beginningWith(String words) {
        String heading = words.substring(0, words.indexOf(':') + 1);
        String rest = !heading.isEmpty() && description.startsWith(heading) ? description.substring(heading.length()).strip() : description;
        return new SearchResult(title, Heading.cut(words + " " + rest));
    }

    static String firstSentence(String text) {
        return sentencesOf(text).findFirst().orElse("");
    }

    static Stream<String> sentencesOf(String text) {
        return Stream.of(text.split("(?<=[.!?…])\\s+"));
    }

    /** Whole sentences. Only the first is cut when it is too long. */
    private static String asManyAsFit(List<String> sentences) {
        String words = Heading.cut(sentences.getFirst());
        for (String sentence : sentences.subList(1, sentences.size())) {
            if (words.length() + 1 + sentence.length() <= Heading.MOST_LETTERS) {
                words += " " + sentence;
            }
        }
        return words;
    }
}
