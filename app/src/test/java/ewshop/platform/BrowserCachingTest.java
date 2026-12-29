package ewshop.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.web.server.Compression;
import org.springframework.core.env.Environment;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class BrowserCachingTest {
    private static final String A_YEAR = "public, max-age=31536000, immutable";

    @Autowired MockMvcTester site;
    @Autowired SiteVersion version;

    @ParameterizedTest
    @ValueSource(strings = {"/api/game/units", "/api/game/info", "/api/game/things/Unit_Spark/preview"})
    void anAnswerIsKeptForAYearIfTheAddressNamesTheCurrentVersion(String address) {
        assertThat(site.get().uri(address + "?v=" + version.value())).hasStatusOk().hasHeader("Cache-Control", A_YEAR)
                .hasHeader("X-Site-Version", version.value()).doesNotContainHeader("ETag");
        assertThat(site.get().uri(address + "?v=old")).hasStatusOk().hasHeader("Cache-Control", "no-store")
                .hasHeader("X-Site-Version", version.value());
        assertThat(site.get().uri(address)).hasStatusOk().hasHeader("Cache-Control", "no-store");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/game/things/nothing/preview", "/api/game/nothing"})
    void anErrorIsNeverKept(String address) {
        assertThat(site.get().uri(address + "?v=" + version.value())).hasStatus(404).hasHeader("Cache-Control", "no-store")
                .hasHeader("X-Site-Version", version.value());
    }

    @Test
    void aSavedBuildIsNeverKeptButNamesTheVersionOfItsTechnologies() throws IOException {
        String saved = JsonPath.read(site.post().uri("/api/builds").contentType(MediaType.APPLICATION_JSON)
                .content("{\"selectedFaction\": \"F\", \"techIds\": []}").exchange().getResponse().getContentAsString(), "$.uuid");

        for (String uuid : new String[] {saved, "00000000-0000-0000-0000-000000000000"}) {
            assertThat(site.get().uri("/api/builds/" + uuid + "?v=" + version.value())).hasStatus(uuid.equals(saved) ? 200 : 404)
                    .hasHeader("Cache-Control", "no-store").hasHeader("X-Site-Version", version.value());
        }
    }

    @Test
    void everyPageNamesTheVersionOfTheAnswersAndIsAskedForEveryTime(@Value("${seo.output-dir}") Path generated) throws IOException {
        Files.createDirectories(generated.resolve("encyclopedia/lamps"));
        Files.writeString(generated.resolve("encyclopedia/lamps/index.html"), "<!doctype html>\n<html lang=\"en\">\n<body>lamps</body>");

        for (String address : new String[] {"/units.html", "/__generated-seo/encyclopedia/lamps/index.html"}) {
            assertThat(site.get().uri(address)).hasStatusOk().hasHeader("Cache-Control", "no-cache")
                    .bodyText().contains("\n<html data-version=\"" + version.value() + "\" lang=\"en\">\n<body>");
        }
    }

    @Test
    void anUnchangedPageIsNotSentAgainButItsDateIsNoReasonToKeepIt() {
        MvcTestResult page = site.get().uri("/units.html").exchange();
        String tag = page.getResponse().getHeader("ETag");

        assertThat(tag).startsWith("W/");
        assertThat(site.get().uri("/units.html").header("If-None-Match", tag)).hasStatus(304);
        assertThat(page).doesNotContainHeader("Last-Modified");
        assertThat(site.get().uri("/units.html").header("If-Modified-Since", "Fri, 01 Jan 2100 00:00:00 GMT")).hasStatusOk();
    }

    @Test
    void aScriptIsKeptForAYearButNotTheNewsThatItIsMissing() {
        assertThat(site.get().uri("/assets/lamp-1a2b3c4d.js")).hasStatusOk().hasHeader("Cache-Control", "max-age=31536000, public, immutable");
        assertThat(site.get().uri("/assets/gone-1a2b3c4d.js")).hasStatus(404).doesNotContainHeader("Cache-Control");
    }

    /** A page shows a hundred of them. */
    @Test
    void anIconIsKeptForAWeekWithoutAsking() {
        assertThat(site.get().uri("/svg/lamp.svg")).hasStatusOk().hasHeader("Cache-Control", "max-age=604800, stale-while-revalidate=2592000");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/units.html", "/assets/lamp-1a2b3c4d.js", "/svg/lamp.svg", "/api/game/units"})
    void whatIsMadeOfTextIsSentPacked(String address, @Autowired Environment settings) {
        Compression packed = Binder.get(settings).bind("server.compression", Compression.class).get();
        String type = site.get().uri(address).exchange().getResponse().getContentType();

        assertThat(packed.getEnabled()).isTrue();
        assertThat(packed.getMimeTypes()).contains(type.split(";")[0]);
    }
}
