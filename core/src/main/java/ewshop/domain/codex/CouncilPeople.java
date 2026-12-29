package ewshop.domain.codex;

import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;

/**
 * Who has an effect in the Council and no page of their own.
 *
 * @param random Notables whom the game makes up. It draws their effect from what they can have
 * @param heroes who come with a quest and stand in no list
 */
public record CouncilPeople(List<RandomNotables> random, List<HeroOfAQuest> heroes) {

    /**
     * @param era   the first one; they can have the effect in every later one, too
     * @param of    only Notables of this faction, and only in an empire with its Affinity
     * @param notOf Notables of this faction in an empire with its Affinity cannot have it. All others can
     */
    public record RandomNotables(int era, Optional<Ref> of, Optional<Ref> notOf) {}

    /** @param answer that brings the hero; empty where every answer does */
    public record HeroOfAQuest(String name, Ref quest, Optional<String> answer) {}
}
