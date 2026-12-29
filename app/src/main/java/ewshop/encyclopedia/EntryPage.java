package ewshop.encyclopedia;

import static ewshop.encyclopedia.Parts.part;
import static ewshop.encyclopedia.Parts.row;
import static ewshop.encyclopedia.Parts.rows;
import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.toSet;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.codex.Entry;
import ewshop.core.codex.Entry.Brought;
import ewshop.core.codex.Entry.Cause;
import ewshop.core.codex.Entry.Same;
import ewshop.core.codex.Owner;
import ewshop.core.codex.Status;
import ewshop.encyclopedia.EntryWords.Sentence;
import ewshop.encyclopedia.Names.Named;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * Everything about one thing on one page: the way into the site first, then the answer, then what it has to do with others. The parts are those
 * of an entry of the Codex, in the same order and with the same words. A part without anything in it is not there.
 */
class EntryPage {
    private static final Set<Kind> ACTIONS = Set.of(Kind.ACTION, Kind.CONSTRUCTION_ACTION, Kind.FACTION_ACTION);
    /** Only heroes have what one of these has. */
    private static final Set<Kind> OF_HEROES = Set.of(Kind.HERO, Kind.HERO_SKILL, Kind.HERO_SKILL_TREE);
    /** Nothing else says what these do, so it stands with what brings them. */
    private static final Set<Kind> EXPLAINED_HERE = Set.of(Kind.ABILITY, Kind.COUNCILOR_EFFECT, Kind.PARTNER_EFFECT, Kind.STATUS, Kind.TRAIT);
    /** A text can be about many more than a player wants to read. */
    private static final int MOST_THAT_NAME_IT = 8;

    private final Addresses addresses;
    private final AllFacts facts;
    private final Map<Ref, Status> statuses;
    private final GameWords words;
    private final Names names;
    private final int units;

    /** @param units how many a player can get */
    EntryPage(Addresses addresses, AllFacts facts, Map<Ref, Status> statuses, GameWords words, int units) {
        this.addresses = addresses;
        this.facts = facts;
        this.statuses = statuses;
        this.words = words;
        this.names = new Names(addresses);
        this.units = units;
    }

    Html of(Entry entry) {
        Facts own = facts.of(entry);
        return Html.all(head(entry), theWayIn(entry), whatItSays(entry, own), Html.all(own.parts()), whoHasIt(entry), whatBringsIt(entry),
                whatSpreadsIt(entry), whatItBrings(entry, own), whatNeedsIt(entry), whatCannotBeWithIt(entry),
                whatTakesItAway(entry), whatDependsOnIt(entry), togetherWithOthers(entry), namedIn(entry),
                theSameName(entry), outOfDate(entry),
                entry.lore().or(() -> entry.text().filter(_ -> own.onlyATale())).map(tale -> Html.styled("p", "lore", words.text(tale))).orElse(Html.NOTHING));
    }

    private Html head(Entry entry) {
        Html kind = Html.link(Listing.of(entry.ref().kind()).orElseThrow().address(), EntryWords.kindLine(entry));
        Html faction = entry.faction().map(owner -> Html.all(Html.text(" · "), Html.link(addresses.of(owner), owner.name()))).orElse(Html.NOTHING);
        Html councilor = entry.councilor().map(one -> Html.styled("p", "muted", Html.text("Kind of Councilor: " + one))).orElse(Html.NOTHING);
        Html alsoCalled = entry.alsoCalled().map(sentence -> Html.styled("p", "muted", Html.text(sentence))).orElse(Html.NOTHING);
        return Html.tag("header", Html.styled("p", "kicker", kind, faction), Html.nameOnTop(entry.ref().name()), alsoCalled, councilor);
    }

    private Html outOfDate(Entry entry) {
        return entry.outOfDate().map(said -> part(said.heading(), 0, Html.styled("p", "muted", words.text(said.text())))).orElse(Html.NOTHING);
    }

    private Html whatItSays(Entry entry, Facts own) {
        List<EffectLine> effects = entry.effects().filter(_ -> !own.sayAll()).orElse(List.of());
        List<EffectLine> never = entry.never().orElse(List.of());
        // A few have the same words twice, as a text and as lines.
        Optional<List<Piece>> text = entry.text().filter(it -> !own.onlyATale() && !isSaidBy(it, effects));
        boolean silent = entry.text().isEmpty() && effects.isEmpty() && never.isEmpty() && entry.lore().isEmpty() && !entry.notInTheStandardGame()
                && own.isEmpty();
        Html says = Html.all(own.inBoxes(), own.below(),
                entry.active().map(active -> Html.styled("p", "muted", Html.text(EntryWords.use(active, userOf(entry))))).orElse(Html.NOTHING),
                text.map(it -> Html.tag("p", words.text(it))).orElse(Html.NOTHING),
                own.heading().map(when -> Html.tag("p", Html.text(when))).orElse(Html.NOTHING), words.effects(effects, never),
                silent ? words.nothingAbout(entry.ref()) : Html.NOTHING,
                entry.notInTheStandardGame()
                        ? Html.tag("p", Html.text("The standard game leaves this way to win out: no player can win by it there.")) : Html.NOTHING,
                entry.status().map(status -> howItEnds(status, entry.broughtBy().orElse(List.of()))).orElse(Html.NOTHING));
        return says.isEmpty() ? Html.NOTHING : Html.styled("div", "says", says);
    }

    private static boolean isSaidBy(List<Piece> text, List<EffectLine> lines) {
        return !lines.isEmpty() && EffectLine.words(text).equals(String.join(" ", lines.stream().map(EffectLine::words).toList()));
    }

    static String userOf(Entry entry) {
        return whoHas(entry).anyMatch(who -> who.kind() == Kind.UNIT) ? "Unit" : "Hero";
    }

    private Html howItEnds(Status status, List<Cause> broughtBy) {
        Html ends = Html.text(String.join(" ", Endings.of(status, broughtBy)));
        List<Html> immune = status.immuneWith().orElse(List.of()).stream()
                .map(other -> Html.all(Html.text(" "), Html.link(addresses.of(other), other.name()), Html.text(" makes immune."))).toList();
        return ends.isEmpty() && immune.isEmpty() ? Html.NOTHING : Html.styled("p", "ends", ends, Html.all(immune));
    }

    private Html theWayIn(Entry entry) {
        Optional<String> elder = addresses.ofElder(entry.ref().key());
        if (elder.isPresent()) {
            return wayIn(elder.get(), Section.FACTIONS, "See what else comes with this minor faction");
        }
        boolean ofHeroes = isASkillOfHeroes(entry);
        Section section = ofHeroes ? Section.HEROES : Listing.of(entry.ref().kind()).orElseThrow().section;
        Ref shown = ofHeroes ? whoHas(entry).findFirst().orElseThrow().ref() : entry.ref();
        return wayIn(addresses.onTheSiteOrInTheCodex(shown), section, section.reason.formatted(units));
    }

    private static Html wayIn(String address, Section section, String reason) {
        return Html.styled("p", "way-in", Html.button(address, section.toOneThing), Html.tag("small", Html.text(reason)));
    }

    /** An ability that a hero learns. The skill has the same name and says nothing else, so this is its page too. */
    static boolean isASkillOfHeroes(Entry entry) {
        return entry.ref().kind() == Kind.ABILITY && whoHas(entry).anyMatch(who -> who.kind() == Kind.HERO_SKILL)
                && whoHas(entry).map(Owner::kind).allMatch(OF_HEROES::contains);
    }

    private static Stream<Owner> whoHas(Entry entry) {
        return entry.whoHas().stream().flatMap(List::stream);
    }

    private Html whoHasIt(Entry entry) {
        // The line above the name says its faction, and what gives it stands in the next part.
        Set<Ref> said = Stream.concat(entry.faction().stream(), causes(entry.broughtBy()).map(Cause::by)).collect(toSet());
        // The page of a skill that heroes learn says which of them can.
        boolean learned = isASkillOfHeroes(entry);
        List<Owner> others = whoHas(entry).filter(who -> !said.contains(who.ref()) && !(learned && who.kind() == Kind.HERO_SKILL)).toList();
        Optional<String> origin = entry.origin().filter(_ -> isAsked(entry) && entry.points().isEmpty()).map(why -> EntryWords.origin(why, "has"));
        List<Html> withoutAPage = entry.council().map(EntryWords::withoutAPage).orElse(List.of()).stream().map(this::sentence).toList();
        if (others.isEmpty() && withoutAPage.isEmpty() && entry.points().isEmpty() && !entry.ruleOfBattle() && origin.isEmpty()) {
            return Html.NOTHING;
        }
        String alone = entry.faction().isEmpty() && others.isEmpty() ? "In" : "Also in";
        int named = others.size() + entry.council().map(people -> people.heroes().size()).orElse(0);
        return part("Owners", named,
                others.isEmpty() ? Html.NOTHING : names.byKind(Named.having(others), entry.ref().name(), Names.MOST),
                Html.all(withoutAPage),
                entry.points().map(points -> Html.tag("p", Html.text(alone + " a custom faction, for "
                        + EntryWords.withMinus(String.valueOf(points)) + " points."))).orElse(Html.NOTHING),
                entry.ruleOfBattle() ? Html.tag("p", Html.text("It is a rule of battle: the game applies it to every Unit.")) : Html.NOTHING,
                origin.map(why -> Html.tag("p", Html.text(why))).orElse(Html.NOTHING));
    }

    private Html sentence(Sentence words) {
        Html thing = words.thing().map(ref -> Html.link(addresses.of(ref), ref.name())).orElse(Html.NOTHING);
        return Html.tag("p", Html.text(words.before()), thing, Html.text(words.after()));
    }

    /** Of these a player asks who has them, of all others what brings them. */
    private static boolean isAsked(Entry entry) {
        return entry.ref().kind() == Kind.ABILITY || entry.ref().kind() == Kind.TRAIT;
    }

    private Html whatBringsIt(Entry entry) {
        String title = EntryWords.whatBringsIt(entry.ref().kind());
        if (entry.broughtBy().isPresent()) {
            return part(title, entry.broughtBy().get().size(), causes(entry.broughtBy().get(), entry.status(), "on"));
        }
        if (entry.status().filter(Status::fromMonsoons).isPresent()) {
            return part(title, 0, Html.tag("p", Html.text("Some Monsoons give it to the armies of Minor Factions.")));
        }
        if (entry.status().filter(Status::setByTheGame).isPresent()) {
            return part(title, 0, Html.tag("p", Html.text("Set by a rule of the game.")));
        }
        return entry.origin().filter(_ -> !isAsked(entry)).map(why -> part(title, 0, Html.tag("p", Html.text(EntryWords.origin(why, "gives")))))
                .orElse(Html.NOTHING);
    }

    private Html whatSpreadsIt(Entry entry) {
        return entry.spreadBy().map(causes -> part("Spread by", causes.size(),
                Html.styled("p", "muted", Html.text("Only from a Unit that has it already.")), causes(causes, entry.status(), "on"))).orElse(Html.NOTHING);
    }

    private Html whatTakesItAway(Entry entry) {
        return entry.takenAwayBy().map(causes -> part("Removed by", causes.size(),
                causes(causes, entry.status(), "from"))).orElse(Html.NOTHING);
    }

    /** An ability has a row of its own with everybody who has it. Of the others the names are enough. */
    private Html causes(List<Cause> causes, Optional<Status> status, String on) {
        List<Html> ofAbilities = causes.stream().filter(EntryPage::isAnAbility).sorted(comparing(EntryPage::rank))
                .map(cause -> row(Html.link(addresses.of(cause.by()), cause.by().name()), EntryWords.howItComes(on, cause, status), whoHas(cause))).toList();
        List<Cause> others = causes.stream().filter(not(EntryPage::isAnAbility)).toList();
        boolean answers = others.stream().anyMatch(cause -> cause.answer().isPresent());
        return Html.all(rows(ofAbilities),
                others.isEmpty() ? Html.NOTHING
                        : names.byKind(others.stream().map(cause -> new Named(cause.by(), EntryWords.onlyWhen(cause, status))).toList()),
                answers ? Html.styled("p", "note", Html.text("In quotes: the choice that gives it.")) : Html.NOTHING);
    }

    private static boolean isAnAbility(Cause cause) {
        return cause.by().kind() == Kind.ABILITY;
    }

    /** What a Unit has is met most often. An ability that nobody is known to have comes last. */
    private static int rank(Cause cause) {
        return cause.who().map(who -> who.stream().anyMatch(one -> one.kind() == Kind.UNIT) ? 0 : 1).orElse(2);
    }

    private Html whoHas(Cause cause) {
        return cause.who().map(who -> names.byKind(Named.having(who), cause.by().name(), Names.MOST)).orElseGet(() ->
                cause.ruleOfBattle() ? Html.tag("p", Html.text("A rule of battle: every Unit has it."))
                        : cause.origin().map(why -> Html.styled("p", "muted", Html.text(EntryWords.whyNobodyHasIt(why)))).orElse(Html.NOTHING));
    }

    private Html whatItBrings(Entry entry, Facts facts) {
        Kind kind = entry.ref().kind();
        if (kind == Kind.POPULATION && !facts.parts().stream().allMatch(Html::isEmpty)) {
            // How many of them it takes stands beside each.
            return Html.NOTHING;
        }
        List<Brought> own = entry.brings().orElse(List.of()).stream().filter(not(Brought::onlySpread)).toList();
        List<Brought> spread = entry.brings().orElse(List.of()).stream().filter(Brought::onlySpread).toList();
        List<Html> explained = own.stream().filter(one -> EXPLAINED_HERE.contains(one.ref().kind())).map(one -> brought(one, kind)).toList();
        List<Ref> others = own.stream().map(Brought::ref).filter(ref -> !EXPLAINED_HERE.contains(ref.kind())).toList();
        Html brings = own.isEmpty() ? Html.NOTHING : part(EntryWords.whatItBrings(kind, own), kind == Kind.NOTABLE ? 0 : own.size(),
                rows(explained), others.isEmpty() ? Html.NOTHING : names.byKind(Named.all(others), entry.ref().name(), Names.MOST));
        return Html.all(brings, spread.isEmpty() ? Html.NOTHING : whatItSpreads(spread));
    }

    private Html whatItSpreads(List<Brought> spread) {
        Brought first = spread.getFirst();
        String whom = EntryWords.whomItReaches(first.reaches().orElse(List.of()), EntryWords.isBad(statusOf(first)));
        return part("Spreads", spread.size(), Html.styled("p", "muted", Html.text("To " + whom + ", if the target has it already.")),
                Html.tag("div", names.inOneLine(spread.stream().map(Brought::ref).toList())));
    }

    private Html brought(Brought one, Kind by) {
        String seat = by != Kind.NOTABLE ? "" : one.ref().kind() == Kind.COUNCILOR_EFFECT ? "As a councilor"
                : one.ref().kind() == Kind.PARTNER_EFFECT ? "As a companion" : "";
        Html does = words.whatItDoes(one.ref(), one.effects().orElse(List.of()), List.of());
        return row(Html.link(addresses.of(one.ref()), one.ref().name()), seat.isEmpty() ? EntryWords.howItComes(one, statusOf(one)) : seat, does);
    }

    private Optional<Status> statusOf(Brought one) {
        return Optional.ofNullable(statuses.get(one.ref()));
    }

    private Html whatNeedsIt(Entry entry) {
        return entry.neededBy().map(needing -> part("Required by", needing.size(),
                names.byKind(Named.all(needing)))).orElse(Html.NOTHING);
    }

    private Html whatCannotBeWithIt(Entry entry) {
        return entry.notWith().map(closed -> part("Exclusive with", closed.size(),
                names.byKind(Named.all(closed)))).orElse(Html.NOTHING);
    }

    private Html whatDependsOnIt(Entry entry) {
        return entry.askedForBy().map(asking -> part("Interactions", asking.stream().mapToInt(one -> one.by().size()).sum(),
                Html.all(asking.stream().map(one -> Html.all(Html.styled("p", "muted", Html.text(EntryWords.how(one) + ":")),
                        causes(one.by(), Optional.empty(), "on"))).toList()))).orElse(Html.NOTHING);
    }

    private Html togetherWithOthers(Entry entry) {
        Html without = entry.status().flatMap(Status::noEffectWhile).map(others -> together("Overridden by", others)).orElse(Html.NOTHING);
        Html takes = entry.takesTheEffectOf().map(others -> together("Overrides", others)).orElse(Html.NOTHING);
        Html both = Html.all(without, takes);
        return both.isEmpty() ? Html.NOTHING : part("Conflicts", 0, Html.styled("dl", "kinds wide", both));
    }

    private Html together(String how, List<Ref> others) {
        return Html.tag("div", Html.tag("dt", Html.text(how)), Html.tag("dd", names.inOneLine(others)));
    }

    private Html namedIn(Entry entry) {
        return entry.namedIn().map(texts -> part("Mentioned in", texts.size(),
                names.byKind(Named.all(texts), "", MOST_THAT_NAME_IT))).orElse(Html.NOTHING);
    }

    private Html theSameName(Entry entry) {
        // An ability is often called like the skill that has it or the status that it brings, and that one stands above already.
        Set<Ref> said = Stream.of(whoHas(entry).map(Owner::ref), entry.neededBy().stream().flatMap(List::stream), causes(entry.broughtBy()).map(Cause::by),
                entry.askedForBy().stream().flatMap(List::stream).flatMap(one -> one.by().stream()).map(Cause::by),
                entry.brings().stream().flatMap(List::stream).map(Brought::ref)).flatMap(refs -> refs).collect(toSet());
        List<Html> others = entry.sameName().orElse(List.of()).stream().filter(other -> !said.contains(other.ref()) && !Namesakes.addsNothing(other, entry))
                .map(this::sameName).toList();
        return others.isEmpty() ? Html.NOTHING : part("Same name", others.size(), rows(others));
    }

    private Html sameName(Same other) {
        // Two units of one name mostly have the same numbers, and those are not what tells them apart.
        if (other.ref().kind() == Kind.UNIT && other.faction().isPresent()) {
            return row(Html.link(addresses.of(other.ref()), EntryWords.kindOf(other)), "", Html.text(other.faction().get().name()));
        }
        return row(Html.link(addresses.of(other.ref()), EntryWords.kindOf(other)), other.faction().map(Ref::name).orElse(""),
                other.says().map(lines -> words.effects(lines, List.of())).orElseGet(() -> whatIsDifferent(other)));
    }

    private Html whatIsDifferent(Same other) {
        return Html.all(other.saysNothingElse() ? Html.styled("p", "muted", Html.text("The game says the same about it.")) : words.nothingAbout(other.ref()),
                other.whoHas().map(who -> names("Owners", who)).orElse(Html.NOTHING),
                other.broughtBy().map(causes -> names(EntryWords.whatBringsIt(other.ref().kind()), causes)).orElse(Html.NOTHING),
                other.origin().map(why -> Html.tag("p", Html.text(EntryWords.whyNobodyHasIt(why)))).orElse(Html.NOTHING));
    }

    private Html names(String title, List<Ref> refs) {
        return Html.tag("p", Html.styled("span", "muted", Html.text(title + ": ")), names.inOneLine(refs));
    }

    private static Stream<Cause> causes(Optional<List<Cause>> causes) {
        return causes.stream().flatMap(List::stream);
    }
}
