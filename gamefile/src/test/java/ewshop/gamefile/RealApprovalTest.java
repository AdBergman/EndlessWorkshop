package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Approval;
import ewshop.domain.Approval.ByTechnology;
import ewshop.domain.Approval.Cause;
import ewshop.domain.Approval.ForATime;
import ewshop.domain.Approval.OfFaction;
import ewshop.domain.Approval.Stage;
import ewshop.domain.ApprovalAction;
import ewshop.domain.ApprovalAction.Gain;
import ewshop.domain.Building;
import ewshop.domain.District;
import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.How;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Resource;
import ewshop.domain.Technology;
import ewshop.domain.Thing;
import ewshop.domain.Yield;
import ewshop.domain.quest.Outcome;
import ewshop.domain.quest.Outcome.Sort;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;

/** Whatever in the real game names Approval is on the page about it, once and for whom it is. On a developer's machine only: the file is private. */
@EnabledIf("theRealFileIsHere")
class RealApprovalTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    /** Everything else that names Approval and has no row, with the reason. */
    private static final Map<String, String> WITHOUT_A_ROW = Map.of(
            "ProtectorateTrait_HoyAndLadhran_Trait01", "the row of Hoy and Ladhran has its lines",
            "ProtectorateTrait_HoyAndLadhran_Trait02", "the row of Hoy and Ladhran has its lines",
            "FactionTrait_SandShaper_HateWater", "stands with the tiles beside water",
            "FactionTrait_Custom_Specific_MukagAffinityQuestBundle", "only a faction that a player makes can have it",
            "Aspect_Technology_07", "gives Influence where Approval is high",
            "Status_Empire_ApprovalLoss_Medium", "nothing gives it",
            "Status_Empire_ApprovalLoss_High", "nothing gives it",
            "Status_Settlement_CorruptionPositive", "nothing gives it",
            "Status_Empire_Approval_LastLord_AwakeningQuest", "nothing gives it");

    private static GameData game;
    private static Approval approval;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    static void readTheGame() {
        game = GameFile.read(FILE);
        approval = game.approval();
    }

    /** A new name here is something that the page does not show yet. */
    @Test
    void whatNamesApprovalIsOnThePage() {
        Set<Ref> onThePage = Stream.of(causes().map(Cause::by), approval.technologies().stream().map(ByTechnology::by),
                approval.fromFactions().stream().map(OfFaction::trait), withTheCities(), fromEvents(), fromActions()).flatMap(all -> all).collect(toSet());

        assertThat(game.things().byKey().values().stream().filter(Thing::listed)
                .filter(thing -> thing.effects().stream().anyMatch(line -> line.words().contains("Approval")))
                .map(Thing::ref).filter(thing -> !onThePage.contains(thing)).map(Ref::key))
                .containsExactlyInAnyOrderElementsOf(WITHOUT_A_ROW.keySet());
        assertThat(approval.noneByWater()).isNotEmpty();
        assertThat(approval.ofTheirTile()).isNotEmpty();
    }

    /** What people do together, 10 or more of them, is not among their own lines. How much Corruption takes is not one number. */
    @Test
    void everyLineIsThereOnceWithItsNumber() {
        List<Cause> causes = causes().filter(cause -> cause.needs().isEmpty() && cause.by().kind() != Kind.MINOR_FACTION).toList();
        assertThat(causes).filteredOn(cause -> cause.lines().isEmpty()).extracting(cause -> cause.by().name()).containsExactly("Corruption");
        assertThat(causes).filteredOn(cause -> !cause.lines().isEmpty()).extracting(Cause::by).allSatisfy(by ->
                assertThat(causes.stream().filter(cause -> cause.by().equals(by)).flatMap(cause -> cause.lines().stream())
                        .filter(line -> !line.endsWithColon()).map(EffectLine::words)).containsExactlyInAnyOrderElementsOf(linesOf(by)));
        assertThat(approval.technologies()).allSatisfy(one -> assertThat(one.lines()).extracting(EffectLine::words).isEqualTo(linesOf(one.by())));
    }

    /** Nothing in the file gives a siege, Corruption or two of the steps of Religious Unrest. Another status without a faction needs a look. */
    @Test
    void forWhomItIsIsKnown() {
        Map<Ref, List<Ref>> onlyFor = Stream.concat(game.cities().improvements().stream(), game.cities().districts().stream().map(District::building))
                .collect(toMap(Building::ref, Building::onlyFor));
        assertThat(approval.losses()).filteredOn(loss -> loss.by().kind() == Kind.IMPROVEMENT).isNotEmpty()
                .allSatisfy(loss -> assertThat(loss.onlyFor()).hasSameElementsAs(onlyFor.get(loss.by())));
        Map<Ref, List<Ref>> technologies = game.technologies().technologies().stream().collect(toMap(Technology::ref, Technology::onlyFor));
        assertThat(approval.technologies()).isNotEmpty().allSatisfy(one -> assertThat(one.onlyFor()).isEqualTo(technologies.get(one.by())));
        assertThat(approval.losses()).filteredOn(loss -> loss.by().kind() == Kind.STATUS && loss.onlyFor().isEmpty()).extracting(loss -> loss.by().name())
                .containsExactlyInAnyOrder("Besieged", "Corruption", "Religious Unrest", "Religious Unrest", "Religious Unrest", "Religious Unrest");
        assertThat(causes()).noneMatch(cause -> cause.onlyFor().size() == game.majorFactions().size());
        System.out.println("approval: from events " + approval.givenByEvents() + " and " + approval.takenByEvents());
        assertThat(approval.givenByEvents()).flatExtracting(ForATime::amounts).isNotEmpty().allMatch(amount -> (int) amount > 0);
        assertThat(approval.takenByEvents()).flatExtracting(ForATime::amounts).isNotEmpty().allMatch(amount -> (int) amount < 0);
    }

    /** An army builds an Observatory for Dust, and that becomes a Library. Only "at War" needs nothing that somebody has to build. */
    @Test
    void whatATraitNeedsFirstIsKnown() {
        assertThat(approval.fromFactions()).filteredOn(one -> one.first().isPresent()).singleElement().satisfies(one -> {
            assertThat(one.trait().name()).isEqualTo("Ritual Astronomy");
            assertThat(one.first().orElseThrow().stages()).extracting(RealApprovalTest::inWords)
                    .containsExactly("Observatory from 50 Dust, 1 turns", "Library 5 Glassteel, 2 turns");
            assertThat(one.first().orElseThrow().opener()).map(Ref::name).contains("Deciphering Stone");
            assertThat(one.first().orElseThrow().era()).contains(2);
        });
        assertThat(approval.fromFactions()).filteredOn(one -> one.first().isEmpty() && one.quest().isEmpty())
                .flatExtracting(OfFaction::lines).extracting(EffectLine::words).as("another one can need a building too")
                .containsOnly("+5 Approval on Pacified Village", "Adds an effect to Military Districts:", "+3 Approval per District Level",
                        "+15 Approval on Cities if at War");
        assertThat(game.leftOut()).noneMatch(what -> what.contains("CanEvolveObservatory") || what.contains("tahuk"));
    }

    @Test
    void whatAnActionGivesHasItsPriceInEachStance() {
        assertThat(approval.fromActions()).extracting(one -> one.action().name() + one.stances().stream().map(stance ->
                        " " + stance.name() + " " + stance.price().orElseThrow().amount()).toList() + one.turns().map(turns -> " " + turns).orElse(""))
                .containsExactlyInAnyOrder("Stars' Light[ Pious 20]", "Service of Spirit[ Pious 35]",
                        "Eternal Sunshine[ Open 100,  Pious 50,  Bold 200] 10");
        assertThat(approval.fromActions()).filteredOn(ApprovalAction::inOneCity).singleElement().satisfies(sunshine ->
                assertThat(sunshine.gains()).extracting(RealApprovalTest::inWords).containsExactlyInAnyOrder(
                        "[] +5 Approval per Holy Oculum level on City with Eternal Sunshine Status",
                        "[Pious] +5 Approval per Called Population, 5 turns",
                        "[Pious, Bold] later +10 Approval per Holy Oculum level on City with Eternal Sunshine Status"));
    }

    private static String inWords(Stage stage) {
        return stage.thing().name() + (stage.price().rises() ? " from " : " ") + stage.price().amount() + " " + stage.price().currency().name()
                + ", " + stage.turns().orElseThrow() + " turns";
    }

    private static String inWords(Gain gain) {
        return gain.stances() + (gain.later() ? " later " : " ") + gain.line().words()
                + gain.turns().map(turns -> ", " + turns + " turns").orElse("");
    }

    /** The statuses that an action leaves have no row of their own: the action says the same lines. */
    private static Stream<Ref> fromActions() {
        Set<String> said = approval.fromActions().stream().flatMap(action -> action.gains().stream()).map(gain -> gain.line().words())
                .collect(toSet());
        return game.things().byKey().values().stream().filter(thing -> thing.ref().kind() == Kind.STATUS)
                .filter(thing -> thing.effects().stream().anyMatch(line -> said.contains(line.words()))).map(Thing::ref);
    }

    private static Stream<Cause> causes() {
        return Stream.concat(approval.gains().stream(), approval.losses().stream());
    }

    /** The page takes these out of the answer about Cities, which has them already. */
    private static Stream<Ref> withTheCities() {
        return Stream.of(game.cities().improvements().stream().map(Building::ref), game.cities().districts().stream().map(one -> one.building().ref()),
                game.cities().resources().stream().map(Resource::ref)).flatMap(Function.identity());
    }

    private static Stream<Ref> fromEvents() {
        return game.quests().events().stream().flatMap(event -> event.answers().stream()).flatMap(answer -> answer.gives().shown().stream())
                .filter(outcome -> outcome.sort() == Sort.STATUS && outcome.turns().isPresent()).map(Outcome::things).flatMap(List::stream);
    }

    /** An Improvement that raises it is a row of the Cities, so that only what it takes is a cause here. */
    private static List<String> linesOf(Ref thing) {
        return game.things().byKey().get(thing.key()).effects().stream()
                .filter(line -> line.does(How.TAKES, Yield.Kind.APPROVAL) || thing.kind() != Kind.IMPROVEMENT
                        && (line.does(How.GIVES, Yield.Kind.APPROVAL) || line.does(How.SAVES, Yield.Kind.APPROVAL)
                        || !line.endsWithColon() && line.change().isEmpty() && line.words().contains("Approval")))
                .map(EffectLine::words).toList();
    }
}
