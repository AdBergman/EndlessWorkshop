package ewshop.domain;

import static java.util.stream.Collectors.joining;

import ewshop.domain.quest.Amount.Count;
import ewshop.domain.quest.Amount.Table;
import java.util.Locale;
import java.util.Optional;

/**
 * Something a player is handed at once. It is one of the three.
 *
 * @param thing  a piece of equipment, or a trait for the empire
 * @param heroes a choice of new Heroes
 * @param dust   an amount, or the game's rule for it, such as "40 + 10 × Era"
 * @param byEra  what the rule comes to in each Era; empty where the file has not worked it out
 */
public record Gift(Optional<Ref> thing, Optional<Heroes> heroes, Optional<String> dust, Optional<Table> byEra) {

    /** @param amount how many there are to choose from */
    public record Heroes(int amount, int fromLevel, int toLevel) {}

    public static Gift of(Ref thing) {
        return new Gift(Optional.of(thing), Optional.empty(), Optional.empty(), Optional.empty());
    }

    public static Gift of(Heroes heroes) {
        return new Gift(Optional.empty(), Optional.of(heroes), Optional.empty(), Optional.empty());
    }

    /** @param table is left out when it counts something else than Eras */
    public static Gift ofDust(String amount, Optional<Table> table) {
        return new Gift(Optional.empty(), Optional.empty(), Optional.of(amount), table.filter(one -> one.count() == Count.ERA));
    }

    /** "Era 1 to 3: 300 / 600 / 1,100", or the amount as it is. */
    public Optional<String> amountOfDust() {
        return byEra.map(table -> "Era %d to %d: %s".formatted(table.from(), table.from() + table.values().size() - 1,
                table.values().stream().map(value -> String.format(Locale.ENGLISH, "%,d", value)).collect(joining(" / ")))).or(() -> dust);
    }
}
