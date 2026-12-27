package ewshop.core;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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
            if (value != null || !part.getAnnotatedType().isAnnotationPresent(Nullable.class)) {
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
