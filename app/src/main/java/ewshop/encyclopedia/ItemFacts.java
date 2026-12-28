package ewshop.encyclopedia;

import static java.util.stream.Collectors.joining;

import ewshop.core.Equipment;
import ewshop.core.Heroes.Attribute;
import ewshop.core.Item;
import ewshop.core.Item.Rarity;
import ewshop.core.Item.Type;
import ewshop.core.LootPlace;
import ewshop.core.LootPlace.Where;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Source.Way;
import ewshop.encyclopedia.Facts.Fact;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** What the page Heroes says about a piece of equipment, with its words: {@code frontend/src/heroes/itemWords.ts}. */
class ItemFacts {
    private final Names names;
    private final Ways ways;
    private final AbilityRows abilities;
    private final List<LootPlace> loot;
    /** The names of the numbers that an item can add to, in the order of the page. */
    private final Map<String, String> numbers = new LinkedHashMap<>();

    ItemFacts(Equipment equipment, List<Attribute> attributes, Names names, Ways ways, GameWords words) {
        this.names = names;
        this.ways = ways;
        this.abilities = AbilityRows.of(names.addresses(), words, equipment.abilities());
        this.loot = equipment.loot();
        numbers.put("defense", "Defense");
        numbers.put("health", "Health");
        numbers.put("damageMin", "lowest Damage");
        numbers.put("damageMax", "highest Damage");
        numbers.put("criticalChance", "Critical");
        numbers.put("movement", "Movement");
        attributes.forEach(attribute -> numbers.put(attribute.number(), attribute.ref().name()));
    }

    Facts of(Item item) {
        String rules = Stream.of(Optional.of("It cannot be sold.").filter(_ -> item.sale().isEmpty()),
                Optional.of("An empire can have only one.").filter(_ -> item.onePerEmpire())).flatMap(Optional::stream).collect(joining(" "));
        var from = new ArrayList<>(found(item));
        from.addAll(ways.pairs(item.sources().stream().filter(source -> !isSaidByItsGear(source, item.sources())).toList(), List.of()));
        return Facts.builder().numbers(numbers(item)).below(rules.isEmpty() ? Html.NOTHING : Html.styled("p", "muted", Html.text(rules)))
                .sayAll(true).onlyATale(true)
                .parts(List.of(abilities.part("What it does", item.abilities(), "Hero"), Parts.part("Where it can come from", 0, Parts.pairs(from))))
                .description(description(item)).build();
    }

    private List<Fact> numbers(Item item) {
        var facts = new ArrayList<Fact>();
        bonuses(item).forEach(facts::add);
        item.range().ifPresent(range -> facts.add(new Fact("Range", String.valueOf(range))));
        facts.addAll(List.of(new Fact("Type", type(item.type())), new Fact("Rarity", rarity(item.rarity())),
                new Fact("For", item.heroClass().map(one -> one + "s only").orElse("Every class"))));
        item.sale().ifPresent(sale -> facts.add(new Fact("Sells for", sale.dust() == null ? "Not known" : Prices.number(sale.dust()) + " Dust")));
        return facts;
    }

    private Stream<Fact> bonuses(Item item) {
        return numbers.entrySet().stream().filter(number -> item.bonus().getOrDefault(number.getKey(), 0) != 0)
                .map(number -> new Fact(number.getValue(), signed(item.bonus().get(number.getKey()))));
    }

    private static String signed(int amount) {
        return amount < 0 ? "−" + -amount : "+" + amount;
    }

    /** A hero of the world who comes with it is among the heroes who have it. */
    private static boolean isSaidByItsGear(Source source, List<Source> all) {
        return source.way() == Way.WORLD_HERO && all.stream().anyMatch(other -> other.way() == Way.HERO_GEAR && other.from().equals(source.from()));
    }

    private List<Html> found(Item item) {
        List<LootPlace> places = item.loot().stream().map(loot::get).toList();
        List<Integer> dangers = at(Where.FORTRESS, places).flatMap(place -> place.dangerLevel().stream()).distinct().sorted().toList();
        String danger = dangers.isEmpty() ? "" : ", danger level " + EntryWords.inOneSentence(dangers.stream().map(String::valueOf).toList(), "or");
        List<Ref> enemies = at(Where.BATTLE, places).flatMap(place -> place.against().stream()).distinct().sorted(Ref.BY_NAME).toList();
        String withoutAPage = named(Where.BATTLE, places);
        return List.of(Parts.pair("Curiosity", Html.text(named(Where.CURIOSITY, places))),
                Parts.pair("Curiosity of a quest", Html.text(named(Where.QUEST_CURIOSITY, places))),
                Parts.pair("Fortress", Html.text(at(Where.FORTRESS, places).findAny().map(_ -> named(Where.FORTRESS, places) + danger).orElse(""))),
                Parts.pair("After a battle with", names.inOneLine(enemies),
                        Html.text((enemies.isEmpty() || withoutAPage.isEmpty() ? "" : "; ") + withoutAPage)));
    }

    private static Stream<LootPlace> at(Where where, List<LootPlace> places) {
        return places.stream().filter(place -> place.where() == where);
    }

    private static String named(Where where, List<LootPlace> places) {
        return String.join(", ", at(where, places).flatMap(place -> place.names().stream()).distinct().toList());
    }

    /** "Uncommon armor for Heroes: +20 Defense, +1 Resilience. Abilities: Defense Expert I. Sells for 150 Dust." */
    private List<String> description(Item item) {
        List<String> adds = Stream.concat(bonuses(item).map(bonus -> bonus.value() + " " + bonus.name()),
                item.range().stream().map(range -> "Range " + range)).toList();
        List<String> own = abilities.namesOfItsOwn(item.abilities());
        String head = rarity(item.rarity()) + " " + type(item.type()).toLowerCase(Locale.ROOT)
                + " for " + item.heroClass().map(one -> one + "s").orElse("Heroes");
        return Stream.of(Optional.of(head + (adds.isEmpty() ? "" : ": " + String.join(", ", adds)) + "."),
                Optional.of((own.size() == 1 ? "Ability: " : "Abilities: ") + String.join(", ", own) + ".").filter(_ -> !own.isEmpty()),
                item.sale().flatMap(sale -> Optional.ofNullable(sale.dust())).map(dust -> "Sells for " + Prices.number(dust) + " Dust."))
                .flatMap(Optional::stream).toList();
    }

    private static String type(Type type) {
        return switch (type) {
            case ACCESSORY -> "Accessory";
            case ARMOR -> "Armor";
            case BOW -> "Bow";
            case CONSUMABLE -> "Consumable";
            case EXOTIC -> "Exotic weapon";
            case ONE_HANDED -> "One-handed weapon";
            case PET -> "Pet";
            case TWO_HANDED -> "Two-handed weapon";
        };
    }

    private static String rarity(Rarity rarity) {
        return switch (rarity) {
            case COMMON -> "Common";
            case UNCOMMON -> "Uncommon";
            case RARE -> "Rare";
            case LEGENDARY -> "Legendary";
        };
    }
}
