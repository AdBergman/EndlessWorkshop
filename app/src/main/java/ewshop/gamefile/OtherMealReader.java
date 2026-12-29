package ewshop.gamefile;

import ewshop.domain.Ref;
import ewshop.domain.Yield;
import ewshop.domain.faction.WinningOver.OtherMeal;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** Reads for whom the people of a minor faction do not eat as they do for everybody else. */
final class OtherMealReader {
    /** What the traits that a faction begins with do to the people of others: they eat 100% less, or turn into something else. */
    private static final String TRAITS = """
            SELECT begins.from_key AS faction, begins.to_path AS trait, change.value ->> '$.TargetProperty' AS property
            FROM edges begins
            JOIN edges applies ON applies.from_path = begins.to_path AND applies.proof = 'proven'
            JOIN records effect ON effect.path = applies.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change
            WHERE begins.from_category = 'FactionDefinition' AND begins.json_pointer LIKE '/TraitReferences/%' AND begins.proof = 'proven'
                AND (change.value ->> '$.TargetProperty' = 'PopulationCadaverConversionRate'
                    OR change.value ->> '$.TargetProperty' = 'PopulationFoodConsumption' AND change.value ->> '$.ToTargetOperation' = 4
                        AND json_array_length(change.value, '$.RpnOperationStack') = 0
                        AND change.value ->> '$.ConstantStack[0].RawValue' = -1000
                        AND EXISTS (SELECT 1 FROM json_each(part.value, '$.Path.Validations') who
                            WHERE who.value ->> '$.serializableElementName' = 'Tag_Population_Native' AND who.value ->> '$.Inverted'))
            """;
    private static final String EATEN = "PopulationFoodConsumption";
    /** The game explains the number with a sentence that ends with what the people become. */
    private static final String BECOMES = "SELECT text FROM texts WHERE text_key = '%PopulationCadaverConversionRate' AND ordinal = 0";

    private record Row(String faction, String trait, String property) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;

    OtherMealReader(Export export, Catalogue catalogue, RichText texts, Factions factions) {
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
    }

    List<OtherMeal> read() {
        BadRecords bad = export.bad();
        List<OtherMeal> byTrait = export.sql(TRAITS).query(Row.class).stream()
                .flatMap(row -> bad.leaveOutIfBad(row.trait, "what the people of others eat", () -> of(row)).stream()).distinct().toList();
        List<OtherMeal> withoutFood = factions.major().stream().filter(faction -> factions.noUseFor(faction).contains(Yield.Kind.FOOD))
                .flatMap(faction -> bad.leaveOutIfBad(faction, "what it pays for people", () -> new OtherMeal(catalogue.withKey(faction),
                        Optional.empty(), Optional.of(catalogue.withKey("GameDust")), Optional.empty())).stream()).toList();
        bad.reportIfNone("faction for whom the people of others eat nothing", byTrait.stream().filter(meal -> meal.into().isEmpty()));
        bad.reportIfNone("faction for whom the people of others turn into something else", byTrait.stream().filter(meal -> meal.into().isPresent()));
        bad.reportIfNone("faction that pays for people without Food", withoutFood.stream());
        return Stream.concat(byTrait.stream(), withoutFood.stream()).sorted(Comparator.comparing(OtherMeal::faction, Ref.BY_NAME)).toList();
    }

    private OtherMeal of(Row row) {
        Optional<Ref> into = row.property.equals(EATEN) ? Optional.empty() : Optional.of(export.sql(BECOMES).query(String.class).optional()
                .flatMap(texts::read).flatMap(text -> text.stream().flatMap(piece -> piece.link().stream()).reduce((_, last) -> last))
                .orElseThrow(() -> new IllegalStateException("does not say what they turn into")));
        return new OtherMeal(catalogue.withKey(row.faction), catalogue.listedAt(row.trait), Optional.empty(), into);
    }
}
