package ewshop.core;

import java.util.Optional;

/**
 * Something a player is handed at once. It is one of the three.
 *
 * @param thing  a piece of equipment, or a trait for the empire
 * @param heroes a choice of new Heroes
 * @param dust   an amount, or the game's rule for it, such as "40 + 10 × Era"
 */
public record Gift(Optional<Ref> thing, Optional<Heroes> heroes, Optional<String> dust) {

    /** @param amount how many there are to choose from */
    public record Heroes(int amount, int fromLevel, int toLevel) {}

    public static Gift of(Ref thing) {
        return new Gift(Optional.of(thing), Optional.empty(), Optional.empty());
    }

    public static Gift of(Heroes heroes) {
        return new Gift(Optional.empty(), Optional.of(heroes), Optional.empty());
    }

    public static Gift ofDust(String amount) {
        return new Gift(Optional.empty(), Optional.empty(), Optional.of(amount));
    }
}
