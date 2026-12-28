package ewshop.core.quest;

import ewshop.core.Ref;
import java.util.Optional;

/** Where something leads. */
public record Stop(Ref quest, Optional<Place> place) {}
