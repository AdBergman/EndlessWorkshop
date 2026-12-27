package ewshop.build;

import ewshop.core.OldTechnologies;
import ewshop.core.Ref;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A saved build with what its words mean in today's game. The first five parts are as they were saved; the old page reads only those.
 *
 * @param faction      empty when the game has no such faction
 * @param technologies one for each of {@code techIds}, in the same order
 */
record OpenedBuild(UUID uuid, String name, String selectedFaction, List<String> techIds, LocalDateTime createdAt,
                   Optional<Ref> faction, List<Step> technologies) {

    /**
     * @param technology     empty when the game no longer has it, and when several have the saved name today, but none for this faction
     * @param oldName        what a technology was called that the game no longer has, if a key was saved and we know its name
     * @param forThisFaction the faction of the build can have it. False without a technology
     */
    record Step(String stored, Optional<Ref> technology, Optional<String> oldName, boolean forThisFaction) {}

    static OpenedBuild of(SavedBuild build, OldTechnologies game) {
        Optional<Ref> faction = game.faction(build.selectedFaction());
        String key = faction.map(Ref::key).orElse(build.selectedFaction());
        List<Step> steps = build.techIds().stream().map(stored -> game.find(key, stored)
                .map(technology -> new Step(stored, Optional.of(technology.ref()), Optional.empty(), technology.isFor(key)))
                .orElseGet(() -> new Step(stored, Optional.empty(), OldTechnologies.nameOfDroppedKey(stored), false))).toList();
        return new OpenedBuild(build.uuid(), build.name(), build.selectedFaction(), build.techIds(), build.createdAt(), faction, steps);
    }
}
