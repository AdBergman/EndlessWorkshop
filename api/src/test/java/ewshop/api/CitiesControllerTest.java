package ewshop.api;

import static java.util.stream.Collectors.joining;
import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.Configuration;
import com.jayway.jsonpath.JsonPath;
import com.jayway.jsonpath.Option;
import ewshop.testing.AnswerFile;
import ewshop.testing.ApiTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@ApiTest
class CitiesControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForTheCities() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/cities").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("cities", "CitiesAnswer", "cityTypes", json);
    }

    @Test
    void aHigherLevelBelongsToItsDistrict() {
        assertThat(JsonPath.<List<String>>read(json, "$.districts[*].building.ref.name")).containsExactly("Attic", "Lamp Post", "Reed Torch");
    }

    @Test
    void whoNeverHasTheDistrictOrTheLevelIsNotNamedThere() {
        assertThat(names("District_Post", "$.levels[*].number")).containsExactly(2, 3);
        assertThat(names("District_Post", "$.levels[0].needs[*].amount")).containsExactly(3, 1);
        assertThat(names("District_Post", "$.levels[0].needs[0].onlyFor[*].name")).containsExactly("Lantern Guild");
        assertThat(names("District_Post", "$.levels[0].needs[1].onlyFor[*].name")).containsExactly("Owl Court");
        assertThat(names("District_Post", "$.levels[0].needs[1].of.name")).containsExactly("Reed Torch");
    }

    @Test
    void aLevelThatDoesNotSayWhoCanHaveItIsNotConfirmedAndTheNextOneNeither() {
        assertThat(names("District_Post", "$.levels[0].needs[?(@.notConfirmed)].onlyFor[*].name")).containsExactly("Owl Court");
        assertThat(names("District_Post", "$.levels[1].needs[?(@.notConfirmed)].onlyFor[*].name")).containsExactly("Owl Court");
        assertThat(names("District_Post", "$.levels[1].needs[?(!@.notConfirmed)].onlyFor[*].name")).containsExactly("Lantern Guild");
    }

    @Test
    void whatCountsAsMoreThanOneNeighbourSaysForWhomAndWhatDoesNotCountIsNamed() {
        assertThat(JsonPath.<List<String>>read(json, "$.levelWeights[*].name")).containsExactly("Attic", "Lamp Post", "Town Hall");
        assertThat(JsonPath.<List<Integer>>read(json, "$.levelWeights[*].weight")).containsExactly(4, 2, 2);
        assertThat(JsonPath.<List<String>>read(json, "$.levelWeights[*].onlyFor[*].name")).containsExactly("Lantern Guild", "Owl Court");
        assertThat(JsonPath.<List<String>>read(json, "$.levelWeights[*].district.name")).containsExactly("Attic", "Lamp Post");
        assertThat(JsonPath.<List<String>>read(json, "$.notForLevels[*].name")).containsExactly("Reed Torch");
    }

    @Test
    void whatNoCityBuildsHasNoPrice() {
        assertThat(names("District_HeroDen", "$.building.costs[*]")).isEmpty();
        assertThat(names("District_HeroDen", "$.building.yields[*].when")).containsExactly("per Moth");
    }

    @Test
    void aLevelRepeatsALineWhenItGivesTheSameOnceMore() {
        assertThat(names("District_Post", "$.levels[0].adds[*].text[0].text")).containsExactly("+4 ");
        assertThat(names("District_Post", "$.levels[1].name")).containsExactly((Object) null);
        assertThat(names("District_Post", "$.levels[1].adds[*].text[0].text")).containsExactly("+2 ");
    }

    @Test
    void aFactionsOwnStandsForTheCommonOneThatIsClosedToIt() {
        assertThat(names("District_Torch", "$.building.standsFor.name")).containsExactly("Lamp Post");
        assertThat(names("District_Torch", "$.building.onlyFor[*].name")).containsExactly("Reed Folk");
        assertThat(names("District_Post", "$.building.onlyFor[*].name")).containsExactly("Lantern Guild", "Owl Court");
        assertThat(improvement("Improvement_Reed_Soup", "$.standsFor.key")).containsExactly("Improvement_Soup");
        assertThat(improvement("Improvement_Soup", "$.onlyFor[*].name")).containsExactly("Lantern Guild", "Owl Court");
    }

    @Test
    void whatOnlyOthersFindIsClosedThoughTheGateIsOpen() {
        assertThat(improvement("Improvement_Perch", "$.onlyFor[*].name")).containsExactly("Lantern Guild", "Owl Court");
    }

    @Test
    void theEraCanDifferByFaction() {
        assertThat(names("District_Post", "$.building.era")).containsExactly(1);
        assertThat(names("District_Post", "$.building.eraByFaction[*].faction.name")).containsExactly("Lantern Guild", "Owl Court");
        assertThat(names("District_Post", "$.building.eraByFaction[*].era")).containsExactly(2, 1);
        assertThat(improvement("Improvement_Soup", "$.eraByFaction[*].era")).containsExactly(1, 2);
        assertThat(improvement("Improvement_Reed_Soup", "$.eraByFaction[*]")).isEmpty();
    }

    @Test
    void aGrowingPriceIsTheRuleInTheGamesWords() {
        assertThat(names("District_Post", "$.building.costs[*].rule"))
                .containsExactly("40 + 10 × Lamp Posts + 3 × Districts built + change to the District cost, at most 900", "5 × Moths");
        assertThat(names("District_Post", "$.building.costs[*].amount")).isEmpty();
        assertThat(names("District_Torch", "$.priceChanges[*].text[0].text")).hasSize(1);
        assertThat(names("District_Torch", "$.building.effects[*]")).isEmpty();
    }

    @Test
    void aGrowingPriceHasItsPartsAndSaysWhetherTheThingItselfCounts() {
        assertThat(names("District_Post", "$.building.costs[*].grows.from")).containsExactly(40);
        assertThat(names("District_Post", "$.building.costs[*].grows.by[*].per")).containsExactly("Lamp Post", "District");
        assertThat(names("District_Torch", "$.building.costs[*].grows.from")).containsExactly(6);
        assertThat(names("District_Torch", "$.building.costs[*].grows.by[*].amount")).containsExactly(3);
        assertThat(names("District_Torch", "$.building.costs[*].amount")).containsExactly(6);
        assertThat(JsonPath.<List<String>>read(json, "$.notInPrices[*].name")).containsExactly("Attic", "Reed Torch", "Town Hall");
        assertThat(JsonPath.<List<String>>read(json, "$.notInPrices[*].district.name")).containsExactly("Attic", "Reed Torch");
    }

    @Test
    void whatIsSaidTwiceIsShownOnce() {
        assertThat(names("District_Post", "$.building.effects[*].text[0].text")).containsExactly("+4 ", "+10 Night Honey stock capacity on Empire", "-10% Labour cost on Soup Kitchen",
                "Flame Honey slots on ");
    }

    /** The file has the formula, and never a number for "Honey slots for each level". */
    @Test
    void anAmountThatTheFileNeverSaysIsSaidInWordsAtEveryLevel() {
        assertThat(words("District_Post", "$.building.effects[3].text[*].text"))
                .isEqualTo("Flame Honey slots on Wicks, more with each District Level; how many is not known");
        assertThat(words("District_Post", "$.building.effects[3].atHigherLevels[*].text"))
                .isEqualTo("More \u00a0Honey slots, how many is not known");
    }

    /** The Reed Torch has the same tag, and the Lantern Guild cannot build it. */
    @Test
    void whatATraitChangesStandsWithItsFactionAndWhatItTakesAwayIsNotForThem() {
        assertThat(names("District_Post", "$.traits[*].faction.name")).containsExactly("Lantern Guild");
        assertThat(names("District_Post", "$.traits[0].lines[*].text[0].text")).containsExactly("Posts hold no Night Honey.", "+3 Wicks per ");
        assertThat(names("District_Post", "$.traits[0].general[*].text[0].text")).containsExactly("+2 Moths on Districts of level 2 or higher");
        assertThat(names("District_Post", "$.building.effects[?(@.notFor)].text[1].text")).containsExactly("Wicks");
        assertThat(names("District_Post", "$.building.effects[*].notFor[*].name")).containsExactly("Lantern Guild");
        assertThat(names("District_Torch", "$.traits[*].faction.name")).containsExactly("Reed Folk");
    }

    @Test
    void aYieldHasItsNumberAndWhatItDependsOn() {
        assertThat(names("District_Post", "$.building.yields[*].of")).containsExactly("dust", "food");
        assertThat(names("District_Post", "$.building.yields[*].amount")).containsExactly(4, 1);
        assertThat(names("District_Post", "$.building.yields[*].when")).containsExactly("per Level", "for each adjacent Bog");
        assertThat(names("District_Post", "$.building.yields[?(@.perLevel)].of")).containsExactly("dust");
        assertThat(improvement("Improvement_Reed_Soup", "$.yields[*].of")).containsExactly("food", "dust");
        assertThat(improvement("Improvement_Reed_Soup", "$.yields[*].amount")).containsExactly(2);
    }

    @Test
    void aNeighbourSaysHowMuchHowOftenAndWhichDistrictsItCanBe() {
        assertThat(names("District_Post", "$.adjacency[*].of")).containsExactly("food", "food");
        assertThat(names("District_Post", "$.adjacency[*].amount")).containsExactly(1, -2);
        assertThat(names("District_Post", "$.adjacency[*].each")).containsExactly(true, false);
        assertThat(names("District_Post", "$.adjacency[0].beside[*].name")).containsExactly("Bog");
        assertThat(names("District_Post", "$.adjacency[0].beside[*].districts[*]")).isEmpty();
        assertThat(names("District_Post", "$.adjacency[1].beside[*].name")).containsExactly("Lamp Post");
        assertThat(names("District_Post", "$.adjacency[1].beside[*].districts[*].name")).containsExactly("Lamp Post", "Reed Torch");
        assertThat(names("District_Torch", "$.adjacency[0].beside[*].name")).containsExactly("Pond", "Deep Pond");
    }

    @Test
    void aLineSaysWhichDistrictsItNames() {
        assertThat(improvement("Improvement_Reed_Soup", "$.effects[0].districts[*]")).isEmpty();
        assertThat(improvement("Improvement_Reed_Soup", "$.effects[1].districts[*].name")).containsExactly("Reed Torch");
        assertThat(improvement("Improvement_Reed_Soup", "$.effects[3].districts[*].name")).containsExactly("Lamp Post", "Reed Torch");
        assertThat(improvement("Improvement_Reed_Soup", "$.yields[?(@.of == 'dust')].districts[*].name")).containsExactly("Reed Torch");
        assertThat(improvement("Improvement_Reed_Soup", "$.saves[*]")).containsExactly("dust");
    }

    @Test
    void aConditionSaysWhenItsWordsAreTheGamesOwn() {
        assertThat(names("District_Post", "$.placement[*].text[0].text")).containsExactly("Beside a ", "Not in a Bog.");
        assertThat(names("District_Post", "$.placement[?(@.byGame)].text[1].text")).containsExactly("wick");
    }

    @Test
    void anArmyThatComesWithABuildingIsCounted() {
        assertThat(improvement("Improvement_Perch", "$.givesUnits[*].unit.name")).containsExactly("Drifter");
        assertThat(improvement("Improvement_Perch", "$.givesUnits[*].amount")).containsExactly(2);
    }

    @Test
    void aResourceSaysWhatIsPaidWithIt() {
        assertThat(JsonPath.<List<String>>read(json, "$.resources[*].ref.name")).containsExactly("Lamp Oil", "Night Honey");
        assertThat(resource("Resource_Oil", "$.usedBy[*].name")).contains("Honey Press");
        assertThat(resource("Resource_Oil", "$.marketPrice")).containsExactly((Object) null);
        assertThat(resource("Resource_Oil", "$.booster[*]")).isEmpty();
        assertThat(resource("Resource_Honey", "$.booster[*]")).isNotEmpty();
    }

    @Test
    void aResourceSaysWhatItCostsLaterAndWhatGivesIt() {
        assertThat(resource("Resource_Honey", "$.marketPrice.atStock[*].stock")).containsExactly(0, 20, 60);
        assertThat(resource("Resource_Honey", "$.marketPrice.atStock[*].price")).containsExactly(50, 30, 22);
        assertThat(resource("Resource_Honey", "$.marketPrice.least")).containsExactly(22);
        assertThat(resource("Resource_Honey", "$.givenBy[*].ref.name")).containsExactly("Soup Kitchen");
        assertThat(resource("Resource_Oil", "$.givenBy[*]")).isEmpty();
    }

    private List<Object> names(String district, String path) {
        return read("$.districts[?(@.building.ref.key == '" + district + "')]", path);
    }

    private String words(String district, String path) {
        return names(district, path).stream().map(Object::toString).collect(joining());
    }

    private List<Object> improvement(String key, String path) {
        return read("$.improvements[?(@.ref.key == '" + key + "')]", path);
    }

    private List<Object> resource(String key, String path) {
        return read("$.resources[?(@.ref.key == '" + key + "')]", path);
    }

    /** Always a list: empty when the answer does not have it. */
    private List<Object> read(String which, String path) {
        Map<String, Object> one = JsonPath.<List<Map<String, Object>>>read(json, which).getFirst();
        var lists = Configuration.defaultConfiguration()
                .addOptions(Option.ALWAYS_RETURN_LIST, Option.SUPPRESS_EXCEPTIONS);
        return JsonPath.using(lists).parse(one).read(path);
    }
}
