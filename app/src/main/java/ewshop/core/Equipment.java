package ewshop.core;

import java.util.List;

/**
 * The equipment of heroes.
 *
 * @param abilities every ability of these items, once
 * @param loot      every place where some of them can be found, once. An item names them by their number here, from 0
 */
public record Equipment(List<Item> items, List<Ability> abilities, List<LootPlace> loot) {}
