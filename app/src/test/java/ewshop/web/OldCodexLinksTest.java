package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.old.OldAddress;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.net.URI;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the controller that serves the Codex, for both have the address /codex. */
class OldCodexLinksTest {
    private static final GameData GAME = GameFile.read(TestGameFile.create());

    private final MockMvcTester site = MockMvcTester.of(codexLinks(), new SitePages(GAME, Codex.of(GAME), new Addresses(GAME)));

    private static OldCodexLinks codexLinks() {
        var old = new HashMap<>(AddressesTest.oldAddresses());
        old.put("actions/copper-rush", new OldAddress("ActionTypeCopperRush"));
        old.put("actions/oil-tax", new OldAddress("ActionTypeOilTax", Optional.of("GameDust")));
        old.put("actions/evensong", new OldAddress("ActionTypeEvensong"));
        return new OldCodexLinks(GAME, new Addresses(GAME, old), Map.of("Unit_Old_Heron", "Heron", "CostModifier_Old", "Oil -50%"));
    }

    @ParameterizedTest
    @CsvSource({
            "/codex?category=districts&entry=District_Torch,       /cities?open=District_Torch",
            "/codex?entry=District_Torch,                          /cities?open=District_Torch",
            "/codex?category=districts&entry=District_HeroDen,     /cities?open=District_HeroDen",
            "/codex/?category=improvements&entry=Improvement_Soup, /cities?open=Improvement_Soup",
            "/codex?category=resources&entry=Resource_Honey,       /cities?open=Resource_Honey",
            "/codex?category=extractors&entry=Extractor_Honey,     /cities?open=Extractor_Honey"})
    void anOldLinkOpensItsBuilding(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @ValueSource(strings = {"District_Post_2", "District_Post_4"})
    void aHigherLevelOpensTheFirst(String level) {
        assertThat(site.get().uri(URI.create("/codex?category=districts&entry=" + level)))
                .hasStatus(302).hasHeader("Location", "/cities?open=District_Post");
    }

    @ParameterizedTest
    @CsvSource({
            "District_OldPost,       /cities?open=District_Post",
            "District_OldTallPost,   /cities?open=District_Post",
            "District_Tier2_HeroDen, /cities?open=District_HeroDen",
            "Improvement_OldPerch,   /cities?open=Improvement_Perch"})
    void whatTheGameDroppedOpensTheOneThatHasItsName(String dropped, String today) {
        assertThat(site.get().uri(URI.create("/codex?entry=" + dropped))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @ValueSource(strings = {"Story_Reed_1", "Story_Reed_Old"})
    void anOldLinkOpensItsQuestAlsoWhenNobodyCanReachIt(String quest) {
        assertThat(site.get().uri(URI.create("/codex?category=quests&entry=" + quest))).hasStatus(302).hasHeader("Location", "/quests/" + quest);
    }

    @ParameterizedTest
    @CsvSource({
            "/codex?category=heroes&entry=Hero_Ember,             /heroes?open=Hero_Ember",
            "/codex?entry=Hero_Ember,                             /heroes?open=Hero_Ember",
            "/codex?entry=Skill_Swing,                            /heroes?open=Skill_Swing",
            "/codex/?category=equipment&entry=Equipment_Snuffer,  /heroes?view=equipment&open=Equipment_Snuffer"})
    void anOldLinkOpensItsHeroOrItem(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    /** No answer has it, but the old Codex did. */
    @Test
    void thePageItselfSaysWhatIsLeftOfAHeroWhomNobodyMeets() {
        assertThat(site.get().uri(URI.create("/codex?entry=Hero_Sunken"))).hasStatus(302).hasHeader("Location", "/heroes?open=Hero_Sunken");
    }

    @ParameterizedTest
    @CsvSource({
            "/codex?category=factions&entry=Faction_Reed,               /factions/Faction_Reed",
            "/codex?entry=Faction_Reed,                                 /factions/Faction_Reed",
            "/codex?category=factions&entry=reed-folk,                  /factions/Faction_Reed",
            "/codex/?category=minorfactions&entry=Minor_Marsh,          /factions/Minor_Marsh",
            "/codex?category=diplomatictreaties&entry=Treaty_Lamp_Loan, /factions?view=treaties&open=Treaty_Lamp_Loan"})
    void anOldLinkOpensItsFactionOrTreaty(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    /** The old Codex had him twice, and he comes with the faction. */
    @ParameterizedTest
    @ValueSource(strings = {"/codex?category=heroes&entry=Elder_Marsh", "/codex?category=councilors&entry=Notable_Elder_Marsh"})
    void anElderOpensWhatHisFactionGives(String old) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", "/factions/Minor_Marsh#gets");
    }

    @Test
    void theNewCodexKeepsItsEntryOfAnElder() {
        assertThat(site.get().uri(URI.create("/codex?view=entry&entry=Notable_Elder_Marsh"))).hasStatusOk().hasForwardedUrl("/codex.html");
    }

    @Test
    void thePageItselfSaysThatAnotherOneIsGone() {
        assertThat(site.get().uri(URI.create("/codex?entry=District_Hall")))
                .hasStatus(302).hasHeader("Location", "/cities?open=District_Hall&view=districts");
    }

    /** What had only the old Codex has an entry in the new one, and a unit and a technology have their own pages. */
    @ParameterizedTest
    @CsvSource({
            "/codex?category=abilities&entry=Ability_Hunter, /codex?view=entry&entry=Ability_Hunter",
            "/codex?entry=Ability_Hunter,                    /codex?view=entry&entry=Ability_Hunter",
            "/codex?old=1&entry=Unit_Heron,                  /units?open=Unit_Heron",
            "/codex?category=units&entry=Unit_Heron,         /units?open=Unit_Heron"})
    void anOldLinkToAnyOtherThingOpensItsPage(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    /** By the key of the common District, by what a hand has found, and by the name in our list. */
    @ParameterizedTest
    @CsvSource({
            "Owl_District_Post_2,     /cities?open=District_Post",
            "ActionTypeOilTax,        /codex?view=entry&entry=GameDust",
            "Unit_Old_Heron,          /units?open=Unit_Heron"})
    void whatHasAnotherKeyTodayOpensUnderThatOne(String old, String today) {
        assertThat(site.get().uri(URI.create("/codex?entry=" + old))).hasStatus(302).hasHeader("Location", today);
    }

    /** Two traits are an Evensong, so that is no answer. */
    @ParameterizedTest
    @CsvSource({
            "ActionTypeCopperRush,             copper%20rush", "ActionTypeEvensong, evensong", "CostModifier_Old, Oil%20-50%25",
            "EmpireActionTypeLantern_Glow01,   Lantern%20Glow01", "Faction_Gone, Faction%20Gone", "Nothing, Nothing"})
    void theNameOfWhatIsGoneStandsInTheBoxOfTheSearch(String old, String name) {
        assertThat(site.get().uri(URI.create("/codex?category=actions&entry=" + old)))
                .hasStatus(302).hasHeader("Location", "/codex?q=" + name);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/codex", "/codex/", "/codex?category=districts", "/codex?entry=", "/codex?category=factions", "/codex?q=heron",
            "/codex?view=entry&entry=Ability_Hunter", "/codex?old=1"})
    void everyOtherAddressIsTheCodex(String address) {
        assertThat(site.get().uri(URI.create(address))).hasStatusOk().hasForwardedUrl("/codex.html");
    }
}
