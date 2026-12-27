package ewshop.core;

import java.util.List;
import org.jspecify.annotations.Nullable;

/** @param resourceRules what holds for every resource */
public record Cities(List<District> districts, List<Building> improvements, List<Resource> resources, ResourceRules resourceRules) {

    /** In words. Only a resource that has a booster can be used for one. */
    public record ResourceRules(@Nullable String buying, @Nullable String selling, @Nullable String booster) {}
}
