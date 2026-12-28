package ewshop.core;

import static java.util.stream.Collectors.toCollection;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import org.jspecify.annotations.Nullable;

/** Finds what a reader forgot: a null in a record where only {@code @Nullable}, "the game file does not say", may be null. */
public final class Completeness {
    private Completeness() {}

    /** @return the places of the forbidden nulls, such as {@code Unit.combat.movement} */
    public static List<String> missingIn(Object value) {
        var missing = new ArrayList<String>();
        walk(value, value.getClass().getSimpleName(), missing);
        return missing;
    }

    /**
     * The parts that may be null, and are null in every one of these: probably they have another name now.
     *
     * @return such as {@code Unit.combat}
     */
    public static Set<String> neverThere(Collection<?> all) {
        var found = new TreeMap<String, Boolean>();
        all.forEach(one -> note(one, found));
        return found.entrySet().stream().filter(part -> !part.getValue()).map(Map.Entry::getKey).collect(toCollection(TreeSet::new));
    }

    private static void note(@Nullable Object value, Map<String, Boolean> found) {
        switch (value) {
            case Record group -> {
                for (RecordComponent part : group.getClass().getRecordComponents()) {
                    Object inside = read(part, group);
                    found.merge(group.getClass().getSimpleName() + "." + part.getName(), inside != null || !mayBeNull(part), Boolean::logicalOr);
                    note(inside, found);
                }
            }
            case Collection<?> many -> many.forEach(one -> note(one, found));
            case Map<?, ?> many -> many.values().forEach(one -> note(one, found));
            case Optional<?> perhaps -> perhaps.ifPresent(one -> note(one, found));
            case null, default -> {}
        }
    }

    private static boolean mayBeNull(RecordComponent part) {
        return part.getAnnotatedType().isAnnotationPresent(Nullable.class);
    }

    private static void walk(@Nullable Object value, String place, List<String> missing) {
        switch (value) {
            case null -> missing.add(place);
            case Record group -> walkParts(group, place, missing);
            case Collection<?> many -> many.forEach(one -> walk(one, place + "[]", missing));
            case Object[] many -> walk(Arrays.asList(many), place, missing);
            case Map<?, ?> many -> many.forEach((key, one) -> walk(one, place + "[" + key + "]", missing));
            case Optional<?> perhaps -> perhaps.ifPresent(one -> walk(one, place, missing));
            default -> {}
        }
    }

    private static void walkParts(Record group, String place, List<String> missing) {
        for (RecordComponent part : group.getClass().getRecordComponents()) {
            Object value = read(part, group);
            if (value != null || !mayBeNull(part)) {
                walk(value, place + "." + part.getName(), missing);
            }
        }
    }

    private static @Nullable Object read(RecordComponent part, Record group) {
        try {
            Method accessor = part.getAccessor();
            accessor.setAccessible(true); // the readers' own records are private
            return accessor.invoke(group);
        } catch (IllegalAccessException | InvocationTargetException e) {
            throw new IllegalStateException("Cannot look into " + group.getClass(), e);
        }
    }
}
