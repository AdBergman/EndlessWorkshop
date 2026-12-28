package ewshop.encyclopedia;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.atelier.GameFile;
import ewshop.core.GameData;
import ewshop.core.OldAddress;
import ewshop.core.PageHead;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.codex.Codex;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/** Every page of the encyclopedia from Atelier's real file, on a developer's machine only: the file is private. It prints counts. */
@EnabledIf("ewshop.encyclopedia.RealEncyclopediaTest#theRealFileIsHere")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RealEncyclopediaPagesTest {
    private static final Pattern TAGS = Pattern.compile("<[^>]*>");
    /** What only a file or a program calls something. */
    private static final Pattern NOT_FOR_PLAYERS = Pattern.compile("\\bnull\\b|\\[\\w+]|%\\w+|\\w+_\\w+|\\{\\w*}|Optional");

    private GameData game;
    private Codex codex;
    private Addresses addresses;
    private Encyclopedia encyclopedia;
    private Sitemap sitemap;
    private MockMvcTester site;

    @BeforeAll
    void read() {
        game = GameFile.read(RealEncyclopediaTest.FILE);
        codex = Codex.of(game);
        addresses = new Addresses(game);
        var lists = new ListPages(game, addresses);
        encyclopedia = EncyclopediaTest.of(game, codex, addresses, lists);
        sitemap = new Sitemap(game, codex, addresses, encyclopedia, lists);
        site = MockMvcTester.create(MockMvcBuilders.routerFunctions(encyclopedia, sitemap).build());
    }

    private Stream<Ref> thingsWithAPage() {
        return game.things().byKey().values().stream().map(Thing::ref).filter(thing -> addresses.find(thing.key()).filter(thing::equals).isPresent())
                .filter(thing -> addresses.of(thing).startsWith("/encyclopedia/"));
    }

    private MvcTestResult get(String address) {
        return site.get().uri(URI.create(address)).exchange();
    }

    @Test
    void everyPageHasOneNameADescriptionItsOwnAddressAndOnlyWordsForPlayers() {
        assertThat(thingsWithAPage()).allSatisfy(thing -> {
            PageHead page = encyclopedia.pageOf(thing);
            assertThat(page.title()).startsWith(thing.name()).endsWith(" | Endless Legend 2");
            assertThat(page.description().orElseThrow()).isNotBlank().hasSizeLessThanOrEqualTo(155);
            assertThat(page.address()).contains(addresses.of(thing));
            assertThat(page.content()).containsOnlyOnce("<h1>");
            assertThat(TAGS.matcher(page.content()).replaceAll(" ")).doesNotContainPattern(NOT_FOR_PLAYERS);
            assertThat(page.title() + " " + page.description().orElseThrow()).doesNotContainPattern(NOT_FOR_PLAYERS);
        });
    }

    @Test
    void everyOldAddressThatStaysIsAnsweredAndEveryAddressOfTheSitemapToo() {
        List<String> stay = OldAddress.all().keySet().stream().filter(address -> addresses.thingAt(address).map(addresses::of)
                .filter(("/encyclopedia/" + address)::equals).isPresent()).map(address -> "/encyclopedia/" + address).toList();
        List<String> listed = sitemap.addresses().toList();
        System.out.printf("%d old addresses are answered, %d in the sitemap, %d of them old%n", stay.size(), listed.size(),
                stay.stream().filter(listed::contains).count());

        assertThat(stay).hasSize(1711).allSatisfy(address -> assertThat(get(address)).hasStatusOk());
        assertThat(listed).doesNotHaveDuplicates().filteredOn(address -> address.startsWith("/encyclopedia"))
                .allSatisfy(address -> assertThat(get(address)).hasStatusOk());
    }

    /** For the eyes of whoever changes a page: what a search leaves out, what looks the same there, and how large and how slow the pages are. */
    @Test
    void countsForThePlan() {
        List<Ref> things = thingsWithAPage().toList();
        things.forEach(encyclopedia::pageOf);
        long start = System.nanoTime();
        Map<Ref, PageHead> pages = new TreeMap<>(Ref.BY_NAME);
        things.forEach(thing -> pages.put(thing, encyclopedia.pageOf(thing)));
        long all = (System.nanoTime() - start) / 1_000_000;

        var sizes = pages.values().stream().mapToInt(page -> page.content().length()).summaryStatistics();
        System.out.printf("%d pages in %d ms, %d letters on average, at most %d%n", pages.size(), all, Math.round(sizes.getAverage()), sizes.getMax());
        pages.entrySet().stream().sorted((one, other) -> other.getValue().content().length() - one.getValue().content().length()).limit(5)
                .forEach(page -> System.out.println("  large: " + page.getKey().name() + " " + page.getKey().kind() + " " + page.getValue().content().length()));
        System.out.println("not for a search " + pages.entrySet().stream().filter(page -> !page.getValue().listed())
                .collect(groupingBy(page -> page.getKey().kind() + (isListed(page.getKey()) ? ", thin" : ", nobody can get it"), TreeMap::new, counting())));
        var twins = pages.entrySet().stream().filter(page -> page.getValue().listed())
                .collect(groupingBy(page -> page.getValue().title() + " / " + page.getValue().description().orElse(""), TreeMap::new, counting()));
        twins.values().removeIf(count -> count == 1);
        System.out.println("same title and description: " + twins.size() + " groups, " + twins.values().stream().mapToLong(count -> count).sum() + " pages");
        System.out.println("titles longer than 60: " + pages.entrySet().stream().filter(page -> page.getValue().title().length() > 60)
                .collect(groupingBy(page -> page.getKey().kind(), TreeMap::new, counting())));
        twins.keySet().stream().limit(12).forEach(twin -> System.out.println("  twice: " + twin));
        start = System.nanoTime();
        long listed = sitemap.addresses().count();
        System.out.printf("sitemap: %d addresses in %d ms%n", listed, (System.nanoTime() - start) / 1_000_000);
    }

    private boolean isListed(Ref thing) {
        return game.things().find(thing.key()).filter(Thing::listed).isPresent();
    }
}
