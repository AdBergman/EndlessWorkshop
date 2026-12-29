package ewshop.application.hint;

import static ewshop.domain.InWords.aFew;
import static ewshop.domain.InWords.inOneSentence;
import static ewshop.application.hint.Own.said;
import static ewshop.application.hint.Own.sentence;
import static ewshop.application.hint.Own.under;
import static java.util.stream.Collectors.joining;

import ewshop.domain.Building;
import ewshop.domain.Cities.Booster;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Gift;
import ewshop.domain.Hero;
import ewshop.domain.Item;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Resource;
import ewshop.domain.Technology;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Unit;
import ewshop.domain.Winning.Path;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.Step;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Event.Choice;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Task;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Stream;

/** What the record of a thing adds to its hint. The entry of the Codex does not say it, because the thing has a page of its own. */
final class Records {
    private final Things things;
    private final Optional<Booster> booster;
    private final List<Population> peoples;
    private final Map<String, Own> byKey = new HashMap<>();

    Records(GameData game) {
        things = game.things();
        booster = Optional.ofNullable(game.cities().resourceRules().booster());
        peoples = Stream.of(game.minorFactions().stream().map(MinorFaction::populations), game.majorFactions().stream().map(MajorFaction::populations),
                Stream.of(game.codex().peopleOfNoFaction())).flatMap(populations -> populations).flatMap(List::stream).toList();
        add(game.units().units(), Unit::ref, Records::unit);
        add(game.technologies().technologies(), Technology::ref, Records::technology);
        add(game.cities().buildings(), Building::ref, this::building);
        add(game.cities().resources(), Resource::ref, this::resource);
        add(game.heroes().heroes(), Hero::ref, this::hero);
        game.heroes().skills().forEach(skill -> byKey.put(skill.ref().key(),
                Own.start().more(List.of(skill.level() == 0 ? "from the start" : "level " + skill.level())).build()));
        add(game.equipment().items(), Item::ref, this::item);
        add(game.minorFactions(), MinorFaction::ref, Records::minorFaction);
        add(game.winning().paths(), Path::ref, this::path);
        add(game.quests().quests(), Quest::ref, Records::quest);
        add(game.quests().events(), Event::ref, event ->
                Own.start().first(choice(event.answers().stream().map(Choice::word).toList())).build());
    }

    private <T> void add(List<T> records, Function<T, Ref> ref, Function<T, Own> own) {
        records.forEach(one -> byKey.put(ref.apply(one).key(), own.apply(one)));
    }

    Own of(Ref thing) {
        return byKey.getOrDefault(thing.key(), Own.NOTHING);
    }

    private static Optional<String> inEra(Optional<Integer> era) {
        return era.map(number -> "Era " + number);
    }

    private static Own unit(Unit unit) {
        return Own.start().more(said(Optional.of(unit.unitClass().name()), unit.fromTheStart() ? Optional.of("from the start") : inEra(unit.era())))
                .from(WhereFrom.sources("From", unit.sources())).build();
    }

    private static Own technology(Technology technology) {
        // The game has a sentence of its own for some of them.
        String said = technology.effects().stream().map(EffectLine::words).collect(joining(" "));
        List<String> opens = technology.unlocks().stream().flatMap(unlock -> unlock.thing().map(Ref::name).or(unlock::name).stream()).distinct()
                .filter(name -> !said.contains(name)).toList();
        List<String> gives = technology.gives().stream().map(Records::inWords).distinct().toList();
        return Own.start().more(said(inEra(technology.era())))
                .first(Stream.concat(sentence("Unlocks", aFew(opens)).stream(), sentence("Gives", aFew(gives)).stream()).toList())
                .from(technology.era().isPresent() ? Optional.empty() : WhereFrom.sources("From", technology.sources())).build();
    }

    private static String inWords(Gift gift) {
        return gift.thing().map(Ref::name).or(() -> gift.heroes().map(heroes -> "1 of " + heroes.amount() + " Heroes"))
                .orElseGet(() -> gift.byEra().isPresent() ? "Dust" : gift.amountOfDust().orElseThrow() + " Dust");
    }

    private Own building(Building building) {
        List<String> units = building.givesUnits().stream().map(army -> army.amount() + " × " + army.unit().name()).toList();
        return Own.start().more(said(inEra(building.era()))).instead(sentence("Comes with", inOneSentence(units, "and")))
                .from(enoughPeople(building.ref()).or(() -> WhereFrom.sources("Needs", building.sources()))).build();
    }

    /** "Needs 5 Ametrine Population." */
    private Optional<String> enoughPeople(Ref building) {
        return peoples.stream().flatMap(people -> people.collection().stream().filter(step -> step.opens().contains(building))
                .map(step -> "Needs " + step.at() + " " + withItsKind(people.ref().name()) + ".")).findFirst();
    }

    private static String withItsKind(String people) {
        return people.endsWith("Population") ? people : people + " Population";
    }

    private Own resource(Resource resource) {
        String forHowLong = booster.map(one -> ", for " + one.turns() + " turns").orElse("");
        return Own.start().kind(Optional.of(resource.group() == Resource.Group.LUXURY ? "Luxury resource" : "Strategic resource"))
                .first(under("As a Booster" + forHowLong, resource.booster()))
                .instead(sentence("Pays for", aFew(resource.usedBy().stream().map(Ref::name).distinct().toList())))
                .from(resource.extractor().flatMap(extractor -> WhereFrom.things("From", Stream.of(extractor.ref())))).build();
    }

    private Own hero(Hero hero) {
        return Own.start().more(List.of(hero.heroClass())).first(under("In the Council", effectsOf(hero.councilorEffect())))
                .from(WhereFrom.sources("From", hero.sources())).build();
    }

    private Own item(Item item) {
        return Own.start().kind(Optional.of(item.type().inWords()))
                .more(said(Optional.of(item.rarity().toString()), item.heroClass().map(only -> "for " + only + "s only")))
                .instead(item.abilities().stream().flatMap(ability -> lines(ability, item.ref()).stream()).toList())
                .from(WhereFrom.sources("From", item.sources())).build();
    }

    /** An ability with the name of its item needs no heading. */
    private List<EffectLine> lines(Ref ability, Ref item) {
        return ability.name().equals(item.name()) ? effectsOf(ability) : under(ability.name(), effectsOf(ability));
    }

    private List<EffectLine> effectsOf(Ref thing) {
        return things.find(thing.key()).map(Thing::effects).orElse(List.of());
    }

    private static Own minorFaction(MinorFaction faction) {
        List<EffectLine> gives = faction.alliance().stream().flatMap(alliance -> alliance.effects().stream()).toList();
        return Own.start().more(List.of(faction.temper().ref().name()))
                .first(Stream.concat(under("In your empire", gives).stream(),
                        sentence("Units:", inOneSentence(faction.units().stream().map(unit -> unit.ref().name()).toList(), "and")).stream()).toList()).build();
    }

    private Own path(Path path) {
        List<EffectLine> goals = path.conditions().stream().flatMap(goal -> things.find(goal.ref().key()).stream())
                .flatMap(goal -> goal.text().stream()).map(Own::line).toList();
        return Own.start().first(under("It asks for", goals)).build();
    }

    private static Own quest(Quest quest) {
        List<String> words = quest.answers().stream().flatMap(answer -> answer.word().stream()).toList();
        List<EffectLine> tasks = quest.answers().stream().map(Answer::tasks).flatMap(List::stream).map(Task::objective).filter(Objects::nonNull)
                .distinct().map(Own::line).toList();
        return Own.start().more(quest.place().map(place -> "Chapter " + place.chapter()).stream().toList())
                .first(words.isEmpty() ? tasks.size() > 1 ? under("One of these", tasks) : tasks : choice(words)).build();
    }

    /** What a player answers in a window of the game. */
    private static List<EffectLine> choice(List<String> words) {
        return sentence("You choose", inOneSentence(words.stream().distinct().toList(), "or"));
    }
}
