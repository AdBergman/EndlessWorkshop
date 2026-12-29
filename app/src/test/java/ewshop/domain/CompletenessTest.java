package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class CompletenessTest {
    public record Lamp(String name, @Nullable Integer height, Optional<String> owner, List<Lamp> beside) {}

    @Test
    void notKnownAndNoneAreAllowed() {
        assertThat(Completeness.missingIn(new Lamp("Beacon", null, Optional.empty(), List.of()))).isEmpty();
    }

    @Test
    void aPartThatNoneHasIsNamedOnce() {
        var withoutHeight = new Lamp("Beacon", null, Optional.empty(), List.of(new Lamp("Spark", null, Optional.empty(), List.of())));

        assertThat(Completeness.neverThere(List.of(withoutHeight, withoutHeight))).containsExactly("Lamp.height");
        assertThat(Completeness.neverThere(List.of(withoutHeight, new Lamp("Ember", 2, Optional.empty(), List.of())))).isEmpty();
    }

    @Test
    void aForgottenValueIsFoundHoweverDeep() {
        var forgotten = new Lamp(null, 3, null, Arrays.asList(new Lamp("Spark", 1, Optional.of("Guild"), null), null));

        assertThat(Completeness.missingIn(forgotten)).containsExactly("Lamp.name", "Lamp.owner", "Lamp.beside[].beside", "Lamp.beside[]");
    }
}
