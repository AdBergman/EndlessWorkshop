package ewshop.encyclopedia;

import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.joining;

import ewshop.core.Active;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.codex.CouncilPeople;
import ewshop.core.codex.CouncilPeople.HeroOfAQuest;
import ewshop.core.codex.CouncilPeople.RandomNotables;
import ewshop.core.codex.Entry;
import ewshop.core.codex.Entry.Asking;
import ewshop.core.codex.Entry.Brought;
import ewshop.core.codex.Entry.Cause;
import ewshop.core.codex.Entry.Origin;
import ewshop.core.codex.Entry.Same;
import ewshop.core.codex.Owner;
import ewshop.core.codex.Relation.Lasts;
import ewshop.core.codex.Relation.Reach;
import ewshop.core.codex.Relation.When;
import ewshop.core.codex.Status;
import ewshop.core.codex.Status.On;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * The words around what the game says about a thing. The entry of the Codex has the same: {@code frontend/src/codex/entry/words.ts}. Whom something
 * reaches is tested on both sides with the cases of {@code sameWords.json} beside it.
 */
final class EntryWords {
    private static final int FEW = 3;

    private EntryWords() {}

    /** The line above the name: "Negative status · on a Unit, in battle". */
    static String kindLine(Entry entry) {
        return Stream.of(Optional.of(kindOf(entry)), entry.status().flatMap(EntryWords::onWhat), entry.status().flatMap(Status::turns).map(EntryWords::turns),
                        entry.points().map(points -> withMinus(points + " points")), entry.era().map(era -> "Era " + era),
                        Optional.of("not in the standard game").filter(_ -> entry.notInTheStandardGame()))
                .flatMap(Optional::stream).collect(joining(" · "));
    }

    /** An ability without a use of its own always works. The game calls that a Passive Skill. */
    private static String kindOf(Entry entry) {
        if (entry.status().isPresent()) {
            return kindOf(entry.status().get());
        }
        if (entry.active().isPresent()) {
            return "Active Skill";
        }
        if (entry.ruleOfBattle()) {
            return "Rule of battle";
        }
        return switch (entry.ref().kind()) {
            case ABILITY -> "Passive Skill";
            case TERM -> "Word of the game";
            default -> KindNames.of(entry.ref().kind()).one();
        };
    }

    static String kindOf(Status status) {
        if (status.on() == On.PUBLIC_OPINION) {
            return "Reason of public opinion";
        }
        return status.good() ? "Status" : "Negative status";
    }

    /** Of two that are called the same, the link says what it is: "Status on a Unit, in battle". */
    static String kindOf(Same other) {
        return other.on().map(on -> onWhat(on, other.inBattle()).map(where -> "Status " + where).orElse("Reason of public opinion"))
                .orElseGet(() -> KindNames.of(other.ref().kind()).one());
    }

    private static Optional<String> onWhat(Status status) {
        return onWhat(status.on(), status.inBattle());
    }

    private static Optional<String> onWhat(On on, boolean inBattle) {
        return Optional.ofNullable(switch (on) {
            case ARMY -> "on an Army";
            case EMPIRE -> "on an Empire";
            case HAVEN -> "on a Haven";
            case HERO -> "on a Hero";
            case OBSERVATORY -> "on an Observatory";
            case POPULATION -> "on a Population";
            case PUBLIC_OPINION -> null;
            case SETTLEMENT -> "on a City or Camp";
            case TERRITORY -> "on a Territory";
            case UNIT -> inBattle ? "on a Unit, in battle" : "on a Unit, on the map";
        });
    }

    /** "once in a battle · up to 3 tiles away · hits 7 tiles". */
    static String use(Active active, String who) {
        boolean aroundIt = active.around() && active.range().filter(range -> range == 0).isPresent();
        var parts = new ArrayList<>(List.of(active.use()));
        parts.add(aroundIt ? "around the " + who + ", up to 1 tile away" : active.range().map(range -> range(range, who)).orElse("as far as its own attack"));
        if (active.tiles() == null) {
            parts.add("how many tiles it hits is not known");
        } else if (!aroundIt && active.tiles() != 1) {
            parts.add("hits " + active.tiles() + " tiles");
        }
        return String.join(" · ", parts);
    }

    private static String range(int range, String who) {
        return switch (range) {
            case 0 -> "where the " + who + " stands";
            case 1 -> "1 tile away";
            default -> "up to " + range + " tiles away";
        };
    }

    /**
     * "the target and enemy Units beside the attacker".
     *
     * @param isBad of the status that it is about. The game counts from the side of the target: its allies are the enemies of whoever puts a bad
     *              status on it, and with a good one they are his own Units
     */
    static String whomItReaches(List<Reach> reaches, boolean isBad) {
        String its = isBad ? "enemy Units" : "friendly Units";
        String others = isBad ? "friendly Units" : "enemy Units";
        // Behind "the target", "beside it" would be beside the target.
        String besideIt = reaches.contains(Reach.TARGET) ? " beside the attacker" : " beside it";
        return inOneSentence(reaches.stream().map(reach -> switch (reach) {
            case ITSELF -> "itself";
            case ALLIES -> "all friendly Units";
            case ENEMIES -> "all enemy Units";
            case ALLIES_BESIDE_IT -> "friendly Units" + besideIt;
            case ENEMIES_BESIDE_IT -> "enemy Units" + besideIt;
            case ATTACKER -> "the attacker";
            case TARGET -> "the target";
            case ALLIES_OF_TARGET -> "all " + its;
            case ENEMIES_OF_TARGET -> "all " + others;
            case ALLIES_BESIDE_TARGET -> its + " beside the target";
            case ENEMIES_BESIDE_TARGET -> others + " beside the target";
            case ENEMIES_BESIDE_DEFENDER -> "enemy Units beside it";
            // A test with the real game file watches that its text is still this one.
            case BESIDE_NEW_TILE -> "all Units beside the empty Tile it teleports to (the game's text says: only enemy Units)";
        }).toList(), "and");
    }

    /** "when attacking: on the target; when defending: on enemy Units beside it". */
    static String onWhom(String on, List<Reach> reaches, boolean isBad) {
        List<Reach> attacking = reaches.stream().filter(reach -> reach != Reach.ENEMIES_BESIDE_DEFENDER).toList();
        return attacking.size() == reaches.size() ? on + " " + whomItReaches(reaches, isBad)
                : "when attacking: " + on + " " + whomItReaches(attacking, isBad)
                        + "; when defending: " + on + " " + whomItReaches(List.of(Reach.ENEMIES_BESIDE_DEFENDER), isBad);
    }

    /**
     * Beside the ability that brings a status: "on the target, for the Battle Round". How long is left out where the rules of the status say it.
     *
     * @param on "from" for what takes the status away. Whoever takes a bad one away does it for a friend
     */
    static String howItComes(String on, Cause cause, Optional<Status> status) {
        boolean isAgainst = status.filter(it -> it.good() == on.equals("from")).isPresent();
        return withCommas(cause.reaches().map(reaches -> onWhom(on, reaches, isAgainst)),
                cause.lasts().filter(_ -> status.flatMap(Endings::byRule).isEmpty()).map(EntryWords::lasting),
                Optional.of("not always").filter(_ -> cause.notAlways()));
    }

    /** The same beside the status, on the page of the ability. */
    static String howItComes(Brought brought, Optional<Status> status) {
        String atMost = status.flatMap(Status::ends).isPresent() ? "at most " : "";
        return withCommas(brought.reaches().map(reaches -> onWhom("on", reaches, isBad(status))),
                brought.lasts().map(lasts -> atMost + lasting(lasts)));
    }

    static String how(Asking asking) {
        return asking.words().orElse(asking.by().getFirst().by().kind() == Kind.QUEST ? "A quest asks for it" : "An effect is about it");
    }

    static boolean isBad(Optional<Status> status) {
        return status.filter(not(Status::good)).isPresent();
    }

    private static String lasting(Lasts lasts) {
        return lasts == Lasts.ROUND ? "for the Battle Round" : "until the Battle ends";
    }

    /**
     * What has to be so for a quest, an event, a trait or an action to bring it: "“Loot”, 3 turns", and of a trait who has it. How long a status
     * stays is only worth a word where the status itself says something else.
     */
    static String onlyWhen(Cause cause, Optional<Status> status) {
        return withCommas(cause.answer().map(answer -> "“" + answer + "”"), cause.stance().map(stance -> "in the stance " + stance),
                cause.when().map(when -> when == When.SIGNED ? "when signed" : "when cancelled"),
                cause.who().map(who -> String.join(", ", who.stream().map(Owner::name).toList())),
                cause.turns().filter(turns -> !status.flatMap(Status::turns).equals(Optional.of(turns))).map(EntryWords::turns),
                Optional.of("until something takes it away").filter(_ -> cause.forGood() && status.filter(not(Status::forGood)).isPresent()),
                Optional.of("not always").filter(_ -> cause.notAlways()));
    }

    /** The same in front of names, for the results of a search. */
    static String broughtBy(Kind kind) {
        return switch (kind) {
            case ACTION, CONSTRUCTION_ACTION, FACTION_ACTION -> "Opened by";
            default -> "Brought by";
        };
    }

    static String whatBringsIt(Kind kind) {
        return switch (kind) {
            case ACTION, CONSTRUCTION_ACTION, FACTION_ACTION -> "What opens it";
            case NOTABLE -> "What brings this Notable";
            case TRAIT -> "What gives it";
            default -> "What brings it";
        };
    }

    static String whatItBrings(Kind kind, List<Brought> brings) {
        return switch (kind) {
            case NOTABLE -> "In your Council";
            case POPULATION, ERA_EFFECT -> "What it opens";
            default -> brings.stream().anyMatch(brought -> brought.ref().kind() != Kind.STATUS) ? "What it brings"
                    : brings.size() == 1 ? "The status it brings" : "The statuses it brings";
        };
    }

    /** A sentence about one thing, which is a link on a page. */
    record Sentence(String before, Optional<Ref> thing, String after) {
        String plain() {
            return before + thing.map(Ref::name).orElse("") + after;
        }
    }

    /** Who has an effect in the Council and no page: "A random Notable can have it from Era 3 on." */
    static List<Sentence> withoutAPage(CouncilPeople people) {
        return Stream.concat(people.random().stream().map(EntryWords::random), people.heroes().stream().map(EntryWords::ofAQuest)).toList();
    }

    private static Sentence random(RandomNotables notables) {
        String from = " can have it from Era " + notables.era() + " on";
        if (notables.of().isPresent()) {
            return new Sentence("A random Notable of the ", notables.of(), from + ", but only in an empire with their affinity.");
        }
        return notables.notOf().isEmpty() ? new Sentence("A random Notable" + from + ".", Optional.empty(), "")
                : new Sentence("A random Notable" + from + ", but not one of the ", notables.notOf(), " in an empire with their affinity.");
    }

    private static Sentence ofAQuest(HeroOfAQuest hero) {
        return new Sentence(hero.name() + " has it, a Hero from the quest ", Optional.of(hero.quest()),
                hero.answer().map(answer -> " (answer “" + answer + "”).").orElse("."));
    }

    /** Why nothing stands there that "gives" it, or "has" it. */
    static String origin(Origin origin, String gives) {
        return origin == Origin.NOTHING ? "Nothing in the game's files " + gives + " it. Either the game sets it itself, or it is not used."
                : "Not known. Something in the game's files names it, and they do not say how a player comes by it.";
    }

    /** The same in short, for one of several. */
    static String whyNobodyHasIt(Origin origin) {
        return origin == Origin.NOTHING ? "Nothing in the game's files gives it." : "Who has it: Not known.";
    }

    static String turns(int turns) {
        return turns + (turns == 1 ? " turn" : " turns");
    }

    /** "one, two and 6 more". */
    static String aFew(List<String> names) {
        return names.size() <= FEW ? inOneSentence(names, "and") : names.get(0) + ", " + names.get(1) + " and " + (names.size() - 2) + " more";
    }

    /** "only for the Last Lords" becomes "Only for the Last Lords." */
    static String sentence(String words) {
        return words.isEmpty() ? words : words.substring(0, 1).toUpperCase(Locale.ROOT) + words.substring(1) + ".";
    }

    /** "one, two and three". */
    static String inOneSentence(List<String> words, String and) {
        return words.size() < 2 ? String.join("", words)
                : String.join(", ", words.subList(0, words.size() - 1)) + " " + and + " " + words.getLast();
    }

    @SafeVarargs
    private static String withCommas(Optional<String>... parts) {
        return Stream.of(parts).flatMap(Optional::stream).collect(joining(", "));
    }

    /** The game writes a loss with a hyphen, which many screen readers leave out. */
    static String withMinus(String words) {
        return words.replaceAll("(^|\\s)-(?=\\d)", "$1−");
    }
}
