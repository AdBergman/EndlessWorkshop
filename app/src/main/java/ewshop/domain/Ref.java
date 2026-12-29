package ewshop.domain;

import java.util.Comparator;

/** A link to something with a page of its own. Something without one is a plain name. */
public record Ref(Kind kind, String key, String name) {
    public static final Comparator<Ref> BY_NAME = Comparator.comparing(Ref::name).thenComparing(Ref::key);
}
