package ewshop.encyclopedia;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Hero;
import ewshop.core.Hero.Numbers;
import ewshop.core.HeroSkill;
import ewshop.core.Heroes;
import ewshop.core.Heroes.Attribute;
import ewshop.core.Heroes.CouncilorEffect;
import ewshop.core.Heroes.Trait;
import ewshop.core.Ref;
import ewshop.core.SkillTree;
import ewshop.core.SkillTree.Level;
import ewshop.core.SkillTree.Type;
import ewshop.core.Source;
import ewshop.core.Source.Way;
import ewshop.encyclopedia.Facts.Fact;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** What the page Heroes says about a hero and about a skill, with its words: {@code frontend/src/heroes/}. */
class HeroFacts {
    private final Heroes heroes;
    private final Names names;
    private final Ways ways;
    private final GameWords words;
    private final AbilityRows abilities;
    private final Map<String, Trait> traits;
    private final Map<String, CouncilorEffect> effects;
    private final Map<String, HeroSkill> skills;

    HeroFacts(Heroes heroes, Names names, Ways ways, GameWords words) {
        this.heroes = heroes;
        this.names = names;
        this.ways = ways;
        this.words = words;
        this.abilities = AbilityRows.of(names.addresses(), words, heroes.abilities());
        this.traits = heroes.traits().stream().collect(toMap(trait -> trait.ref().key(), trait -> trait));
        this.effects = heroes.councilorEffects().stream().collect(toMap(effect -> effect.ref().key(), effect -> effect));
        this.skills = heroes.skills().stream().collect(toMap(skill -> skill.ref().key(), skill -> skill));
    }

    Facts of(Hero hero) {
        Html wearing = hero.gear().isEmpty() ? Html.text("nothing") : names.inOneLine(hero.gear());
        Optional<CouncilorEffect> councilor = Optional.ofNullable(effects.get(hero.councilorEffect().key()));
        List<Trait> own = hero.traits().stream().flatMap(trait -> Optional.ofNullable(traits.get(trait.key())).stream()).toList();
        return Facts.builder().numbers(numbers(hero))
                .below(Html.styled("p", "muted", Html.text("At level 1, wearing "), wearing, Html.text(".")))
                .parts(List.of(
                        Parts.part("In the Council", 0, Parts.rows(councilor.stream()
                                .map(effect -> Parts.row(link(effect.ref()), effect.seat(), words.whatItDoes(effect.ref(), effect.effects(), List.of()))).toList())),
                        Parts.part("Traits", own.size(), Parts.rows(own.stream()
                                .map(trait -> Parts.row(link(trait.ref()), "", words.whatItDoes(trait.ref(), trait.effects(), List.of()))).toList())),
                        abilities.part("Abilities", hero.abilities(), "Hero"),
                        Parts.part("How to get this Hero", 0, Parts.pairs(waysTo(hero)))))
                .description(description(hero, councilor, own)).build();
    }

    private Html link(Ref thing) {
        return Html.link(names.addresses().of(thing), thing.name());
    }

    /** With what it wears, as the page shows them. */
    private List<Fact> numbers(Hero hero) {
        Numbers all = hero.withGear();
        Stream<Fact> fight = Stream.of(new Fact("Health", String.valueOf(all.health())),
                new Fact("Damage", FightNumbers.damage(all.damageMin(), all.damageMax())), new Fact("Defense", String.valueOf(all.defense())),
                new Fact("Critical", FightNumbers.critical(all.criticalChance())), new Fact("Range", String.valueOf(hero.range())),
                new Fact("Movement", String.valueOf(all.movement())));
        Stream<Fact> attributes = heroes.attributes().stream().map(attribute -> new Fact(attribute.ref().name(), String.valueOf(of(all, attribute))));
        return Stream.of(fight, attributes, Stream.of(new Fact("Class", hero.heroClass()))).flatMap(facts -> facts).toList();
    }

    private static int of(Numbers all, Attribute attribute) {
        return switch (attribute.number()) {
            case "might" -> all.might();
            case "determination" -> all.determination();
            case "intuition" -> all.intuition();
            case "resilience" -> all.resilience();
            default -> throw new IllegalStateException("There is no number of a hero that is called " + attribute.number());
        };
    }

    /** A quest of its faction is not for the others, and that has to be said. */
    private List<Html> waysTo(Hero hero) {
        List<Source> others = hero.sources().stream().filter(source -> source.way() != Way.DRAW).toList();
        var all = new ArrayList<>(ways.pairs(others, List.of()));
        if (others.size() < hero.sources().size()) {
            all.add(Parts.pair("Hero Draft", Html.text(hero.faction().filter(_ -> hero.drawnWithPopulation())
                    .map(faction -> "for the " + faction.name() + ", and where their Population lives").orElse("for every faction"))));
        }
        return all;
    }

    /** "Defender of the Last Lords. In the Council, as Defense Councilor: +50% Dust …", then its traits. */
    private static List<String> description(Hero hero, Optional<CouncilorEffect> councilor, List<Trait> traits) {
        String who = hero.heroClass() + " of " + hero.faction().map(faction -> "the " + faction.name()).orElse("no faction") + ".";
        Stream<String> inTheCouncil = councilor.stream().flatMap(effect ->
                SearchResult.sentencesOf("In the Council, as " + effect.seat() + ": " + GameWords.sentences(effect.effects())));
        Stream<String> has = traits.isEmpty() ? Stream.empty()
                : Stream.of("Traits: " + String.join(", ", traits.stream().map(trait -> trait.ref().name()).toList()) + ".");
        return Stream.of(Stream.of(who), inTheCouncil, has).flatMap(sentences -> sentences).toList();
    }

    /**
     * "Hero Skill, level 4 of the Archer Skill Tree", and who can learn it. The ability has the name of the skill and stands on the same page.
     *
     * @param ofOneAbility the skills that give it
     */
    Facts ofSkills(List<Ref> ofOneAbility) {
        List<SkillTree> trees = heroes.trees().stream().filter(tree -> tree.levels().stream().map(Level::skills).flatMap(List::stream)
                .anyMatch(ofOneAbility::contains)).toList();
        if (trees.isEmpty()) {
            return Facts.NONE;
        }
        List<Integer> levels = ofOneAbility.stream().flatMap(skill -> Optional.ofNullable(skills.get(skill.key())).stream()).map(HeroSkill::level)
                .distinct().sorted().toList();
        String where = trees.size() > 2 ? trees.size() + " Skill Trees" : EntryWords.inOneSentence(trees.stream().map(HeroFacts::nameOf).toList(), "and");
        String line = "Hero Skill, " + (levels.getFirst() == 0 ? "from the start in "
                : "level " + EntryWords.inOneSentence(levels.stream().map(String::valueOf).toList(), "or") + " of ") + where + ".";
        List<Ref> learners = heroes.heroes().stream().filter(hero -> trees.stream().map(SkillTree::ref).anyMatch(hero.trees()::contains)).map(Hero::ref)
                .toList();
        return Facts.builder().below(Html.styled("p", "muted", Html.text(line)))
                .parts(List.of(Parts.part("Which Heroes can learn it", learners.size(), Html.tag("p", names.inOneLine(learners))))).build();
    }

    /** The trees for one class of one faction all have the same name. */
    private static String nameOf(SkillTree tree) {
        String heroClass = tree.heroClass().orElse("");
        return "the " + tree.ref().name() + (tree.type() != Type.SYNERGY ? ""
                : " for " + heroClass + "s of " + tree.faction().map(faction -> "the " + faction.name()).orElse("no faction"));
    }
}
