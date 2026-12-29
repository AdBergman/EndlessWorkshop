package ewshop.domain.quest;

import ewshop.domain.Ref;
import java.util.Optional;

/** Where something leads. */
public record Stop(Ref quest, Optional<Place> place) {}
