package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.net.URI;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the controller that serves the page, for both have the address /tech. */
class OldTechnologyLinksTest {
    private static final GameData GAME = GameFile.read(TestGameFile.create());

    private final MockMvcTester site = MockMvcTester.of(new OldTechnologyLinks(GAME), new SitePages(GAME, Codex.of(GAME), new Addresses(GAME)));

    @ParameterizedTest
    @CsvSource({
            "/tech?faction=lantern&tech=ground_lens,          /tech?faction=Faction_Lantern&open=Tech_Lens",
            "/tech?faction=LANTERN&tech=Ground%20Lens,        /tech?faction=Faction_Lantern&open=Tech_Lens",
            "/tech/?tech=ground-lens&faction=Faction_Lantern, /tech?faction=Faction_Lantern&open=Tech_Lens",
            "/tech?faction=Faction_Lantern&tech=Tech_Lens,    /tech?faction=Faction_Lantern&open=Tech_Lens",
            "/tech?faction=millers&tech=rope,                 /tech?open=Tech_Rope",
            "/tech?tech=rope,                                 /tech?open=Tech_Rope"})
    void anOldLinkOpensItsTechnology(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @CsvSource({
            "/tech?faction=reed&tech=candle_making,               /tech?faction=Faction_Reed&q=candle%20making",
            "/tech?faction=reed&tech=Necrophage_Technology_09_v2, /tech?faction=Faction_Reed&q=Keystones",
            "/tech?faction=reed&tech=a%26open%3Db%0D%0Ac,         /tech?faction=Faction_Reed&q=a%26open%3Db%0D%0Ac"})
    void whatTheGameNoLongerHasIsSearchedFor(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/tech", "/tech/", "/tech?share=b1", "/tech?share=b1&faction=lantern&tech=rope", "/tech?faction=lantern", "/tech?faction=lantern&tech=",
            "/tech?faction=Faction_Lantern&open=Tech_Lens", "/tech?faction=Faction_Reed&q=candle%20making"})
    void everyOtherAddressIsThePage(String address) {
        assertThat(site.get().uri(URI.create(address))).hasStatusOk().hasForwardedUrl("/tech.html");
    }
}
