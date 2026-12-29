package ewshop.web;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.old.OldAddress;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Every address of the old encyclopedia against Atelier's real file, on a developer's machine only: the file is private. It prints counts. */
@EnabledIf("theRealFileIsHere")
class RealOldAddressesTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");
    /** The keys of our things are plain words, so none is written otherwise in an address. */
    private static final Pattern ITS_KEY = Pattern.compile("(\\w+)(?:#gets)?$");
    private static final String GONE = "not found";

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    /** For 1.0.258. A difference in another version needs a reason: something has left the game, or has another key, which a hand can write into the list. */
    @Test
    void everyOldAddressLeadsInOneStepToAPageThatIsThereOrIsNotFound() {
        GameData game = GameFile.read(FILE);
        Codex codex = Codex.of(game);
        var addresses = new Addresses(game);
        var site = MockMvcTester.of(List.of(new OldEncyclopediaLinks(addresses), new SitePages(game, codex, addresses), new QuestPages(game), new OldCodexLinks(game, addresses)),
                pages -> pages.setControllerAdvice(new UnknownAddresses()).build());

        Map<String, String> places = new TreeMap<>();
        for (String old : OldAddress.all().keySet()) {
            var answer = site.get().uri("/encyclopedia/" + old).exchange();
            String today = answer.getResponse().getHeader("Location");
            assertThat(answer).as(old).hasStatus(today == null ? 404 : 301);
            if (today != null) {
                Matcher key = ITS_KEY.matcher(today);
                assertThat(site.get().uri(URI.create(today))).as(old + " leads to " + today).hasStatusOk();
                assertThat(key.find() && codex.find(key.group(1).replaceFirst("^(?:deed|condition|path)-", "")).isPresent()).as(today).isTrue();
            }
            places.put(old, today == null ? GONE : today.replaceFirst("(?<=[=/#-])" + ITS_KEY.pattern(), "KEY"));
        }

        Map<String, Long> byPlace = places.values().stream().collect(groupingBy(place -> place, TreeMap::new, counting()));
        System.out.println("old addresses " + byPlace);
        assertThat(places).hasSize(2491).containsValue(GONE);
        assertThat(byPlace.get(GONE)).isEqualTo(319);
    }
}
