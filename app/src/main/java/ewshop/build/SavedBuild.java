package ewshop.build;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** A saved build. Technologies stay in the order in which the visitor chose them. The time is UTC. */
record SavedBuild(UUID uuid, String name, String selectedFaction, List<String> techIds, LocalDateTime createdAt) {}
