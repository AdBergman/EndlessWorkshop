package ewshop.seo;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Entry.Cause;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.Relation.Lasts;
import ewshop.domain.codex.Relation.Reach;
import ewshop.domain.codex.Status;
import ewshop.domain.codex.Status.End;
import ewshop.domain.codex.Status.On;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The Codex is tested against the same cases, so that nobody reads two different things about a status. */
class SameWordsTest {
    private static final Path CASES = Path.of("..", "frontend", "src", "codex", "entry", "sameWords.json");

    static Stream<JsonNode> ends() {
        return cases("ends");
    }

    static Stream<JsonNode> reaches() {
        return cases("reaches");
    }

    private static Stream<JsonNode> cases(String of) {
        return JsonMapper.shared().readTree(CASES.toFile()).get(of).valueStream();
    }

    @ParameterizedTest
    @MethodSource("ends")
    void aStatusEndsInTheSameWords(JsonNode one) {
        List<End> rules = one.path("ends").valueStream().map(rule -> new End(rule.get("when").asString(),
                rule.get("onlyIf").valueStream().map(JsonNode::asString).toList(), reach(rule.get("on")))).toList();
        var status = new Status(On.UNIT, true, false, Optional.empty(), false, Optional.of(rules).filter(all -> !all.isEmpty()), false, false,
                Optional.empty(), Optional.empty());
        List<Cause> causes = one.get("causes").propertyStream().map(cause -> broughtBy(cause.getKey(), lasting(cause.getValue()))).toList();

        assertThat(String.join(" ", Endings.of(status, causes))).isEqualTo(one.get("says").asString());
    }

    @ParameterizedTest
    @MethodSource("reaches")
    void whoGetsItIsSaidInTheSameWords(JsonNode one) {
        List<Reach> reaches = one.get("reaches").valueStream().map(SameWordsTest::reach).toList();

        assertThat(EntryWords.onWhom("on", reaches, !one.get("good").asBoolean())).isEqualTo(one.get("says").asString());
    }

    private static Reach reach(JsonNode word) {
        return Stream.of(Reach.values()).filter(reach -> reach.toString().equals(word.asString())).findFirst().orElseThrow();
    }

    private static Lasts lasting(JsonNode word) {
        return Stream.of(Lasts.values()).filter(lasts -> lasts.toString().equals(word.asString())).findFirst().orElseThrow();
    }

    private static Cause broughtBy(String name, Lasts lasts) {
        return new Cause(new Ref(Kind.ABILITY, name, name), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.of(lasts),
                Optional.empty(), false, false, Optional.empty(), Optional.empty(), false);
    }
}
