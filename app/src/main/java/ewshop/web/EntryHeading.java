package ewshop.web;

import static java.util.stream.Collectors.joining;

import ewshop.application.codex.Entry;
import ewshop.application.codex.Owner;
import ewshop.application.heading.Heading;
import ewshop.application.heading.KindNames;
import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** What an entry of the Codex or a row of a table is called outside of itself. The browser has the same titles: {@code titles.ts}. */
final class EntryHeading {
    /** For what the game says nothing about. */
    static final String OF_THE_CODEX =
            "Look up every word, ability, status, trait and action of Endless Legend 2: what it does, who has it, and what brings it.";
    /** A phone cuts at the right. */
    private static final int MOST_LETTERS_OF_A_TITLE = 60;
    /** Of these several factions have one with the same name. */
    private static final Set<Kind> SHARE_NAMES = Set.of(Kind.FACTION_ACTION, Kind.IMPROVEMENT, Kind.TECHNOLOGY, Kind.TRAIT);
    private static final Set<Kind> WITH_THEIR_FACTION = Set.of(Kind.HERO, Kind.UNIT);
    private static final Set<Kind> OF_HEROES = Set.of(Kind.HERO, Kind.HERO_SKILL, Kind.HERO_SKILL_TREE);

    private EntryHeading() {}

    static Heading of(Entry entry) {
        return of(entry, "");
    }

    /** For a technology in the table, which has them by Era. */
    static Heading inEra(Entry entry, int era) {
        return of(entry, ", Era " + era);
    }

    private static Heading of(Entry entry, String era) {
        return new Heading(titleOf(entry, era), Heading.cut(descriptionOf(entry)));
    }

    /** "Swarm · Ability", "Evensong · Reed Folk Trait". */
    private static String titleOf(Entry entry, String era) {
        String name = entry.ref().name();
        Kind kind = entry.ref().kind();
        if (kind == Kind.TERM) {
            return Heading.titled(name + " explained");
        }
        String whose = entry.faction().filter(_ -> WITH_THEIR_FACTION.contains(kind) || SHARE_NAMES.contains(kind) && hasANamesake(entry)).map(faction -> faction.name() + " ").orElse("");
        String title = Heading.titled(name + " · " + whose + (isASkillOfHeroes(entry) ? "Hero Skill" : KindNames.of(kind).one()) + era);
        return kind == Kind.STATUS && title.length() > MOST_LETTERS_OF_A_TITLE ? Heading.titled(name) : title;
    }

    private static boolean hasANamesake(Entry entry) {
        return entry.sameName().stream().flatMap(List::stream).anyMatch(other -> other.ref().kind() == entry.ref().kind());
    }

    private static boolean isASkillOfHeroes(Entry entry) {
        List<Kind> owners = entry.whoHas().stream().flatMap(List::stream).map(Owner::kind).toList();
        return entry.ref().kind() == Kind.HERO_SKILL || entry.ref().kind() == Kind.ABILITY && owners.contains(Kind.HERO_SKILL) && OF_HEROES.containsAll(owners);
    }

    /** What the game says, then what it does. A line of the tooltip that is wrong is not for other sites. */
    private static String descriptionOf(Entry entry) {
        Stream<List<Piece>> effects = entry.effects().stream().flatMap(List::stream).filter(line -> line.really().isEmpty()).map(EffectLine::text);
        return Optional.of(sentences(Stream.concat(entry.text().stream(), effects))).filter(says -> !says.isEmpty())
                .or(() -> entry.lore().map(tale -> sentences(Stream.of(tale)))).orElse(OF_THE_CODEX);
    }

    private static String sentences(Stream<List<Piece>> says) {
        return says.map(EntryHeading::words).filter(words -> !words.isEmpty()).map(words -> words.matches(".*[.:!?…]") ? words : words + ".").collect(joining(" "));
    }

    /** With plain spaces, as in the browser. The game also has ones at which no line may break. */
    static String words(List<Piece> text) {
        return EffectLine.words(text).replaceAll("(?U)\\s+", " ").strip();
    }
}
