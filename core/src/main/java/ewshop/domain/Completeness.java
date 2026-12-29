package ewshop.domain;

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
    /** Asked anew for every record of the game, Java's own look at a record took a third of the time in which the file is read. */
    private static final ClassValue<List<Part>> PARTS = new ClassValue<>() {
        @Override
        protected List<Part> computeValue(Class<?> type) {
            return Arrays.stream(type.getRecordComponents()).map(part -> Part.of(type, part)).toList();
        }
    };

    /** @param name with that of its record, such as {@code Unit.combat} */
    private record Part(String name, boolean mayBeNull, Method accessor) {

        private static Part of(Class<?> group, RecordComponent part) {
            Method accessor = part.getAccessor();
            accessor.setAccessible(true); // the readers' own records are private
            return new Part(group.getSimpleName() + "." + part.getName(), part.getAnnotatedType().isAnnotationPresent(Nullable.class), accessor);
        }

        private @Nullable Object in(Record group) {
            try {
                return accessor.invoke(group);
            } catch (IllegalAccessException | InvocationTargetException e) {
                throw new IllegalStateException("Cannot look into " + group.getClass(), e);
            }
        }
    }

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
                for (Part part : PARTS.get(group.getClass())) {
                    Object inside = part.in(group);
                    found.merge(part.name, inside != null || !part.mayBeNull, Boolean::logicalOr);
                    note(inside, found);
                }
            }
            case Collection<?> many -> many.forEach(one -> note(one, found));
            case Map<?, ?> many -> many.values().forEach(one -> note(one, found));
            case Optional<?> perhaps -> perhaps.ifPresent(one -> note(one, found));
            case null, default -> {}
        }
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
        for (Part part : PARTS.get(group.getClass())) {
            Object value = part.in(group);
            if (value != null || !part.mayBeNull) {
                walk(value, place + part.name.substring(part.name.indexOf('.')), missing);
            }
        }
    }
}
