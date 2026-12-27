package ewshop.core;

/** A link to something with a page of its own. Something without one is a plain name. */
public record Ref(Kind kind, String key, String name) {}
