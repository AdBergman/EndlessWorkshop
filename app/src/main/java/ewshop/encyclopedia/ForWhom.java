package ewshop.encyclopedia;

import ewshop.core.InWords;
import static java.util.function.Predicate.not;

import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Whom a thing is for, in as few names as possible. The same words as in {@code frontend/src/game/forWhom.ts}.
 *
 * @param all the factions that a game can be played with
 */
record ForWhom(List<Ref> all) {

    /**
     * "only for the Last Lords", "not for the Tahuks". Empty where all of them have it.
     *
     * @param onlyFor an empty list means all of them
     */
    Optional<String> words(List<Ref> onlyFor) {
        if (onlyFor.isEmpty() || Set.copyOf(all).equals(Set.copyOf(onlyFor))) {
            return Optional.empty();
        }
        List<Ref> others = all.stream().filter(not(onlyFor::contains)).toList();
        boolean fewer = !others.isEmpty() && others.size() < onlyFor.size() && all.containsAll(onlyFor);
        return Optional.of(fewer ? "not for " + names(others) : "only for " + names(onlyFor));
    }

    /**
     * To say whom a part of a thing is for. That the thing itself is not for the others has been said already.
     *
     * @param owners who can have the thing; an empty list means all of them
     */
    ForWhom among(List<Ref> owners) {
        return owners.isEmpty() ? this : new ForWhom(owners);
    }

    /** "the Last Lords and the Tahuks". */
    static String names(List<Ref> factions) {
        return InWords.inOneSentence(factions.stream().map(faction -> "the " + faction.name()).toList(), "and");
    }
}
