package ewshop.core;

import static java.util.stream.Collectors.toMap;

import java.util.List;
import java.util.Map;

/**
 * The equipment of heroes.
 *
 * @param abilities every ability of these items, once
 * @param loot      every place where some of them can be found, once. An item names them by their number here, from 0
 */
public record Equipment(List<Item> items, List<Ability> abilities, List<LootPlace> loot, Rules rules) {

    /** The class of Heroes that alone can wear an item, by the key of the item. Without those that every Hero can wear. */
    public Map<String, String> onlyClasses() {
        return items.stream().filter(item -> item.heroClass().isPresent())
                .collect(toMap(item -> item.ref().key(), item -> item.heroClass().orElseThrow()));
    }

    /** What the game says when a player changes or sells the equipment of a hero, in its own sentences. */
    public record Rules(List<List<Piece>> wearing, List<List<Piece>> selling) {}
}
