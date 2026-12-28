package ewshop.atelier;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * A quest in the words of the export.
 *
 * @param opening the talk before the first answer
 * @param windows the talks by their name. One can be missing
 */
record QuestFlow(Tale story, @Nullable String opening, @Nullable Chapter chapter, List<Choice> choices,
                 Map<String, Optional<List<TalkPage>>> windows) {

    /**
     * @param line     of quests that follow each other
     * @param scenario it belongs to something like the tutorial
     */
    record Tale(@Nullable String line, @Nullable List<String> factions, @Nullable Boolean customFaction, @Nullable String scenario,
                @Nullable String minorFaction, @Nullable List<Ending> endings) {}

    record Ending(String result, String plain) {}

    /** @param chapter several chapters can have the same number: the story goes on in one of them */
    record Chapter(String chapter, int number, int index) {}

    /**
     * @param choice the name of the answer from inside the game
     * @param steps  one of them comes, and all but the hidden ones can
     */
    record Choice(@Nullable String choice, List<Button> buttons, List<Version> steps, List<Opened> opens) {}

    record Button(String key) {}

    /** @param trigger the event that brings the quests */
    record Opened(String trigger, List<String> quests) {}

    /**
     * @param weight how often it comes, beside the others
     * @param picks  what the game looks for before it can give this one
     */
    record Version(@Nullable String objective, String objectiveState, List<Completion> completion, Integer weight, Boolean hidden,
                   @Nullable String startDialog, @Nullable String endDialog, List<Failure> failureConditions, List<Effect> rewards,
                   List<Effect> conditionalRewards, List<Effect> hiddenRewards, @Nullable Conditions onlyIf, @Nullable Conditions picks) {

        boolean canCome() {
            return !hidden && !Conditions.isNever(onlyIf) && !Conditions.isNever(picks);
        }

        /** Where the file names nothing that makes it fail, it still can: when what it asks for is gone. */
        boolean canFail() {
            return failureConditions.isEmpty() || failureConditions.stream().anyMatch(failure -> !Boolean.TRUE.equals(failure.never()));
        }
    }

    record Completion(String type, @Nullable Sentence sentence, @Nullable List<Price> price) {}

    record Sentence(@Nullable String plain, List<Parameter> parameters) {}

    record Parameter(@Nullable String field, Effect.@Nullable Amount amount, List<String> records, @Nullable String key, @Nullable String atRunTime) {

        Parameter withoutAmount() {
            return new Parameter(field, null, records, key, atRunTime);
        }
    }

    record Price(String what, Effect.@Nullable Amount amount) {}

    record Failure(String plain, @Nullable Boolean never) {}
}
