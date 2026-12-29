package ewshop.application.codex;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;

/**
 * Who or what has a thing: a link, with the faction beside it.
 *
 * @param faction whose skill, trait or unit it is. "A Hero's skill" alone does not say it
 */
public record Owner(Kind kind, String key, String name, Optional<Ref> faction) {

    public static Owner of(Ref ref, Optional<Ref> faction) {
        return new Owner(ref.kind(), ref.key(), ref.name(), faction);
    }

    public Ref ref() {
        return new Ref(kind, key, name);
    }

    public static List<Ref> refs(List<Owner> owners) {
        return owners.stream().map(Owner::ref).toList();
    }
}
