package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** What a player can answer in a quest, in the words of the button. */
final class QuestAnswers {
    /** A quest that asks nothing has one answer without a button. Where an answer has several, they lead to the same. */
    private static final String ANSWERS = """
            SELECT quest.path AS quest, choice.key AS number, choice.value ->> '$.choice' AS key, button.text AS words
            FROM derived_fields quest JOIN json_each(quest.value, '$.choices') choice
            LEFT JOIN texts button ON button.text_key = choice.value ->> '$.buttons[0].key' AND button.ordinal = 0 AND button.unfinished = 0
            WHERE quest.field = 'questFlow'
            """;

    private record Answer(String quest, int number, @Nullable String key, @Nullable String words) {}

    private final RichText texts;
    private final Map<String, List<Answer>> byQuest;

    QuestAnswers(Export export, RichText texts) {
        this.texts = texts;
        byQuest = export.sql(ANSWERS).query(Answer.class).stream().collect(groupingBy(Answer::quest));
        export.bad().reportIfNone("answer to a quest", byQuest.values().stream().flatMap(List::stream).filter(answer -> answer.words != null));
    }

    /** @param number from 0, in the order of the game */
    Optional<String> words(@Nullable String quest, int number) {
        return answers(quest).stream().filter(answer -> answer.number == number).findFirst().flatMap(answer -> texts.plain(answer.words));
    }

    /** @param key the name of the answer from inside the game */
    Optional<String> words(@Nullable String quest, String key) {
        return answers(quest).stream().filter(answer -> key.equals(answer.key)).findFirst().flatMap(answer -> texts.plain(answer.words));
    }

    /** It does not matter what the player answers. */
    boolean areAll(@Nullable String quest, Collection<String> keys) {
        return answers(quest).stream().allMatch(answer -> keys.contains(answer.key));
    }

    private List<Answer> answers(@Nullable String quest) {
        return byQuest.getOrDefault(quest, List.of());
    }
}
