package ewshop.encyclopedia;

import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * What the record of a thing says beside its entry in the Codex. Only a thing with a page of its own on the site has any.
 *
 * @param numbers     its values by name, such as Health 140
 * @param below       a line that belongs to them
 * @param sayAll      the lines of the entry only repeat the numbers
 * @param onlyATale   the text of the entry answers nothing, so it stands at the end
 * @param heading     when the lines of the entry come true, such as "As a Resource Booster:"
 * @param parts       of the page, with links to other things
 * @param kind        for the title of the page where its kind alone says too little: "Technology, Era 4"
 * @param description for the results of a search: sentences, the most important one first. Empty where the entry says it well
 */
@Builder(toBuilder = true)
record Facts(List<Fact> numbers, Html below, boolean sayAll, boolean onlyATale, Optional<String> heading, List<Html> parts,
             Optional<String> kind, List<String> description) {
    static final Facts NONE = new Facts(List.of(), Html.NOTHING, false, false, Optional.empty(), List.of(), Optional.empty(), List.of());

    record Fact(String name, String value) {}

    static FactsBuilder builder() {
        return NONE.toBuilder();
    }

    boolean isEmpty() {
        return numbers.isEmpty() && below.isEmpty() && parts.stream().allMatch(Html::isEmpty);
    }

    Html inBoxes() {
        return numbers.isEmpty() ? Html.NOTHING : Html.styled("dl", "numbers", Html.all(numbers.stream()
                .map(fact -> Html.tag("div", Html.tag("dt", Html.text(fact.name)), Html.tag("dd", Html.text(fact.value)))).toList()));
    }
}
