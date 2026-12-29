package ewshop.domain;

import ewshop.domain.faction.MinorFaction.Way;
import ewshop.domain.faction.WinningOver.Change;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quests;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * Every way to win a game with the standard options, and what is chosen before the game and changes the way there: how good the computer
 * players are, and the speed.
 *
 * @param reckoning     null when the game file does not say how an empire comes to its path
 * @param turnsToHold   how long everything that a path asks for has to be held, at Normal speed. Null when the file has no single number
 * @param sharedVictory the treaty that lets partners win together
 * @param maps          the usual one first
 * @param fixedPrices   some prices that are the same at every speed
 */
@Builder(toBuilder = true)
public record Winning(@Nullable Reckoning reckoning, @Nullable Integer turnsToHold, List<Path> paths, List<OtherWay> otherWays,
                      Optional<Ref> sharedVictory, List<MapType> maps, List<Deed> deeds, List<Difficulty> difficulties, List<Speed> speeds,
                      List<FixedPrice> fixedPrices) {

    /**
     * The event in which an empire chooses its path.
     *
     * @param event      its name
     * @param tidefall   it comes after this one
     * @param onYourPath what an empire that has chosen the same path thinks of you from then on
     * @param onAnother  the same for one on another path
     */
    public record Reckoning(String event, int tidefall, List<EffectLine> onYourPath, List<EffectLine> onAnother) {}

    /** The same with the traits that a quest can add. */
    public Winning with(Quests quests) {
        List<Quest> reachable = quests.quests().stream().filter(Quest::reachable).toList();
        return toBuilder().paths(paths.stream().map(path -> path.with(reachable)).toList()).build();
    }

    /**
     * @param gives      to whoever follows the path
     * @param fromQuests more traits that stand for the path, for whoever gives the right answer in a quest
     */
    public record Path(Ref ref, Optional<List<Piece>> text, List<Condition> conditions, List<Trait> gives, List<QuestTrait> fromQuests) {
        private Path with(List<Quest> quests) {
            return new Path(ref, text, conditions, gives, quests.stream().flatMap(quest -> traitsOf(quest)
                    .map(trait -> new QuestTrait(trait, quest.ref(), quest.factions(), quest.customFaction()))).toList());
        }

        private Stream<Ref> traitsOf(Quest quest) {
            return quest.answers().stream().flatMap(Answer::everything).filter(outcome -> outcome.counts().filter(ref::equals).isPresent())
                    .flatMap(outcome -> outcome.things().stream()).distinct();
        }
    }

    /**
     * @param factions      that can get the quest; null when it comes to whoever plays
     * @param customFaction a faction that the player puts together can get it, too
     */
    public record QuestTrait(Ref trait, Ref quest, @Nullable List<Ref> factions, boolean customFaction) {}

    /** @param opens what can be built with it */
    public record Trait(Ref ref, List<EffectLine> effects, List<Ref> opens) {}

    /**
     * @param text         what it asks for. With {@code byMap} only the words in front of the number. Null when the file does not say
     * @param byMap        for a number that is not the same in every game
     * @param technologies those that count, when it asks for technologies
     * @param monument     what has to be built, when it asks for buildings
     * @param pacifying    when it asks for villages
     */
    public record Condition(Ref ref, @Nullable List<Piece> text, Optional<ByMap> byMap, List<Ref> technologies, Optional<Monument> monument,
                            Optional<Pacifying> pacifying) {}

    /**
     * @param rule null when the file has a rule of another form: then the number is not known
     * @param unit the words behind the number
     */
    public record ByMap(@Nullable Rule rule, List<Piece> unit) {}

    /** √ Territories of the map × ({@code share} ÷ ({@code plus} + √ major empires) + {@code always}). How the game rounds it is not known. */
    public record Rule(BigDecimal share, BigDecimal plus, BigDecimal always) {}

    /** @param price of all of them, at Normal speed. Null when the price of one is not a single number */
    public record Monument(Ref building, int count, @Nullable List<Payment> price) {}

    public record Payment(int amount, Ref currency) {}

    /**
     * @param cannotParley the factions to which this way is shut
     * @param rebuilding   whoever has destroyed a village can rebuild it, which pacifies it too. No faction is shut out of that
     * @param cheaper      what only one faction can have
     */
    public record Pacifying(List<Ref> cannotParley, List<Ref> cannotBribe, boolean rebuilding, List<Cheaper> cheaper) {}

    public record Cheaper(Way way, Change change) {}

    /**
     * It has no page of its own.
     *
     * @param atTheLastTurn it is decided when the turns of the game are over
     */
    public record OtherWay(String key, String name, Optional<List<Piece>> text, boolean atTheLastTurn) {}

    /** @param tidefalls when each of them comes, at Normal speed. Null when the file does not say */
    public record MapType(String name, @Nullable List<Turns> tidefalls) {}

    /** Any turn from the first to the last of these. */
    public record Turns(int from, int to) {}

    /**
     * Only the first empire that does it gets something for it.
     *
     * @param text             what has to be done. Null when the file does not say
     * @param tidefall         it belongs to the time of this one, 1 for the first
     * @param protectorateSlots with these, more minor factions can join
     * @param heroes           a choice of new Heroes
     */
    public record Deed(Ref ref, @Nullable List<Piece> text, int tidefall, List<EffectLine> effects, Optional<Integer> protectorateSlots,
                       Optional<Gift.Heroes> heroes) {}

    /**
     * What the computer players may do, and the bonuses.
     *
     * @param text         the game's own sentence
     * @param peace        they keep it with the players; empty when nothing holds them to it
     * @param warFromTurn  the first turn in which one plans a war, at every speed; empty when that never happens
     * @param technologies so many more than the player with the fewest has; empty when there is no limit
     * @param territories  the same for Territories
     * @param armies       how many they want: 0.5 is half as many as usual
     * @param seesAll      they know of armies that they cannot see
     * @param cities       what each of their Cities makes more or less
     * @param lessIndustry so many percent less for Units, Districts and most Improvements
     * @param lessInfluence the same for Foundations
     * @param yourUnits    empty when they get nothing
     */
    @Builder
    public record Difficulty(String key, String name, Optional<List<Piece>> text, Optional<Peace> peace, Optional<Integer> warFromTurn,
                             Optional<Integer> technologies, Optional<Integer> territories, BigDecimal armies, boolean seesAll,
                             InCities cities, Optional<Integer> lessIndustry, Optional<Integer> lessInfluence,
                             Optional<UnitBonus> yourUnits, Optional<UnitBonus> theirUnits, Optional<Upkeep> lessUpkeep) {}

    /** @param untilTurn at Normal speed, and later in a slower game; empty when it never ends */
    public record Peace(Optional<Integer> untilTurn) {}

    /**
     * In percent.
     *
     * @param eachTidefall so much more after each of them
     */
    public record UnitBonus(BigDecimal damage, BigDecimal health, Optional<BigDecimal> experience, Optional<Growth> eachTidefall) {}

    public record Growth(BigDecimal damage, BigDecimal health, Optional<BigDecimal> experience) {}

    /** So many percent less Dust for each unit, and so many more after each Tidefall. */
    public record Upkeep(BigDecimal percent, BigDecimal eachTidefall) {}

    /** Empty where it is as usual. Industry and Dust always have the same. */
    public record InCities(Optional<More> industryAndDust, Optional<More> science, Optional<More> influence, Optional<More> food,
                           Optional<More> approval) {}

    /**
     * In percent, and below 0 when it is less. Mostly it grows with the Eras, and an empire with many Territories gets less of it.
     *
     * @param upToTerritories the percentages hold up to so many. With twice as many it is half. Empty when their number changes nothing
     * @param eras            some of them, enough to see how it grows
     */
    public record More(Optional<Integer> upToTerritories, List<InEra> eras) {
        private static final List<Integer> ERAS = List.of(1, 3, 6);

        public record InEra(int era, int percent) {}

        /** @param perEra the share is so many times higher in each Era, in the first one too */
        public static More of(BigDecimal share, BigDecimal perEra, int upToTerritories) {
            return new More(Optional.of(upToTerritories), ERAS.stream().map(era -> new InEra(era,
                    share.multiply(perEra.pow(era)).movePointRight(2).setScale(0, RoundingMode.HALF_UP).intValueExact())).toList());
        }

        public static More always(int percent) {
            return new More(Optional.empty(), ERAS.stream().map(era -> new InEra(era, percent)).toList());
        }
    }

    /**
     * What another speed multiplies, and what it sets.
     *
     * @param describedTurn   the last turn in the game's own text, where that says another one
     * @param prices          most of them
     * @param tidefalls       the turn of each
     * @param hold            the turns for which a path's goals have to be held
     * @param statuses        the turns that a status lasts
     * @param turnsWithoutCapital an empire that has lost it, or its last army before its first City, is out of the game after so many turns
     * @param turnsWithoutDust the same for one that has no Dust and still loses some
     */
    @Builder
    public record Speed(String key, String name, int lastTurn, Optional<Integer> describedTurn, BigDecimal prices, BigDecimal tidefalls,
                        BigDecimal hold, BigDecimal statuses, int turnsWithoutCapital, int turnsWithoutDust) {}

    /**
     * @param words    a sentence that says how much it is
     * @param factions only they pay it; empty for everybody
     */
    public record FixedPrice(String words, List<Ref> factions) {}
}
