package ewshop.application.hint;

import ewshop.application.heading.KindNames;
import ewshop.domain.InWords;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Source.Way;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** Where a thing comes from, in one short sentence: the surest way by its name, and how many others there are. */
final class WhereFrom {
    private static final int BY_NAME = 2;

    /** @param kind of what gives it; empty where only its words can be said */
    private record From(Optional<Kind> kind, String words, String name) {
        static From of(Ref thing) {
            return new From(Optional.of(thing.kind()), "the " + inASentence(thing.kind()) + thing.name(), thing.name());
        }

        /** Empty where the game has no name for it. */
        static Optional<From> of(Source source) {
            Optional<String> words = switch (source.way()) {
                case DRAW -> Optional.of("a Hero Draft");
                case MARKET -> Optional.of("the Marketplace");
                case PROFILE -> Optional.of("your profile, outside the game");
                case STARTING_ARMY -> Optional.of("the first Army");
                case GAUGE -> source.name().map(name -> source.step().map(step -> "step " + step + " of ").orElse("") + name);
                default -> Optional.empty();
            };
            return words.map(some -> new From(Optional.empty(), some, some)).or(() -> source.from().map(From::of));
        }

        /** "quest " in front of a name. That the Hydracorns are a minor faction, or the Archite Extractor an extractor, the name says. */
        private static String inASentence(Kind kind) {
            return switch (kind) {
                case EXTRACTOR, MAJOR_FACTION, MINOR_FACTION -> "";
                case HERO_SKILL -> "skill ";
                case VICTORY_PATH -> "path ";
                default -> small(KindNames.of(kind).one()) + " ";
            };
        }
    }

    private WhereFrom() {}

    /** @param start "From" or "Needs". The surest way comes first */
    static Optional<String> sources(String start, List<Source> sources) {
        boolean onlyEvolves = sources.stream().allMatch(source -> source.way() == Way.EVOLUTION);
        return sentence(start, sources.stream().filter(source -> onlyEvolves || source.way() != Way.EVOLUTION).sorted(Source.SUREST_FIRST)
                .flatMap(source -> From.of(source).stream()));
    }

    static Optional<String> things(String start, Stream<Ref> things) {
        return sentence(start, things.map(From::of));
    }

    /** "From 11 events, such as Bad Omens", "From the quest Digs or the event Bad Omens", "Needs the technology Digs, or one of 4 others". */
    private static Optional<String> sentence(String start, Stream<From> all) {
        List<From> ways = all.distinct().toList();
        if (ways.isEmpty()) {
            return Optional.empty();
        }
        From first = ways.getFirst();
        boolean isOneKind = first.kind.isPresent() && ways.stream().map(From::kind).distinct().count() == 1;
        String words = ways.size() <= BY_NAME ? InWords.inOneSentence(ways.stream().map(From::words).toList(), "or")
                : isOneKind ? "one of " + ways.size() + " " + small(KindNames.of(first.kind.get()).all()) + ", such as " + first.name
                : first.words + ", or one of " + (ways.size() - 1) + " others";
        return Optional.of(InWords.withAStop(start + " " + words));
    }

    /** "Skyscale, Brightscale and 2 more have it". */
    static Optional<String> owners(List<Ref> owners) {
        List<String> names = owners.stream().map(owner -> isAFaction(owner) ? "the " + owner.name() : owner.name()).distinct().toList();
        if (names.isEmpty()) {
            return Optional.empty();
        }
        String words = InWords.aFew(names);
        boolean many = names.size() > 1 || isAFaction(owners.getFirst());
        return Optional.of(words.substring(0, 1).toUpperCase() + words.substring(1) + (many ? " have it." : " has it."));
    }

    private static boolean isAFaction(Ref thing) {
        return thing.kind() == Kind.MAJOR_FACTION || thing.kind() == Kind.MINOR_FACTION;
    }

    /** What is a word of the game keeps its capital letter: the technology, but the Era effect. */
    private static String small(String kind) {
        boolean isAWordOfTheGame = Stream.of("Era", "Hero", "Unit", "District", "Population").anyMatch(kind::startsWith);
        return isAWordOfTheGame ? kind : kind.substring(0, 1).toLowerCase() + kind.substring(1);
    }
}
