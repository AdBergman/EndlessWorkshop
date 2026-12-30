package ewshop.domain;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * Something that a hero wears, carries or uses up.
 *
 * @param heroClass the only class of heroes that can wear it; empty when every class can
 * @param bonus     what it adds to the numbers of the hero, by their names in {@link Hero.Numbers}
 * @param range     of a weapon, in tiles
 * @param abilities without the one that only sets the range
 * @param sale      empty when it cannot be sold
 * @param loot      the places in {@link Equipment#loot()} where it can be found
 */
@Builder
public record Item(Ref ref, Type type, Optional<String> heroClass, Rarity rarity, Map<String, Integer> bonus, Optional<Integer> range,
                   List<Ref> abilities, Optional<Sale> sale, boolean onePerEmpire, List<Integer> loot, List<Source> sources,
                   Optional<List<Piece>> text) {

    public enum Type {
        ACCESSORY("Accessory"),
        ARMOR("Armor"),
        BOW("Bow"),
        CONSUMABLE("Consumable"),
        EXOTIC("Exotic weapon"),
        ONE_HANDED("One-handed weapon"),
        PET("Pet"),
        TWO_HANDED("Two-handed weapon");

        private final String words;

        Type(String words) {
            this.words = words;
        }

        public String inWords() {
            return words;
        }

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    public enum Rarity {
        COMMON,
        UNCOMMON,
        RARE,
        LEGENDARY;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /** @param dust what a player gets for it, before the bonuses of the empire. Null when not known */
    public record Sale(@Nullable Integer dust) {}
}
