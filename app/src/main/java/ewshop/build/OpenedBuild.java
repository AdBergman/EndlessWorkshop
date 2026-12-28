package ewshop.build;

import ewshop.core.OldTechnologies;
import ewshop.core.Ref;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A saved build with what its words mean in today's game. Its name, its faction and the day are as they were saved.
 *
 * @param faction      empty when the game has no such faction
 * @param technologies in the order in which they were saved
 */
record OpenedBuild(UUID uuid, String name, String selectedFaction, LocalDateTime createdAt, Optional<Ref> faction, List<Step> technologies) {

    /**
     * @param stored     the key or the name that was saved
     * @param technology empty when the game no longer has it, and when several have the saved name today, but none for this faction
     * @param oldName    without a technology: what it was called, if a key was saved and we know its name
     */
    record Step(String stored, Optional<Ref> technology, Optional<String> oldName) {}

    static OpenedBuild of(SavedBuild build, OldTechnologies game) {
        Optional<Ref> faction = game.faction(build.selectedFaction());
        String key = faction.map(Ref::key).orElse(build.selectedFaction());
        List<Step> steps = build.techIds().stream().map(stored -> game.find(key, stored)
                .map(technology -> new Step(stored, Optional.of(technology.ref()), Optional.empty()))
                .orElseGet(() -> new Step(stored, Optional.empty(), OldTechnologies.nameOfDroppedKey(stored)))).toList();
        return new OpenedBuild(build.uuid(), build.name(), build.selectedFaction(), build.createdAt(), faction, steps);
    }
}
