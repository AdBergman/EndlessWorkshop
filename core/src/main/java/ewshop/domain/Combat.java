package ewshop.domain;

/** @param criticalChance a fraction: 0.05 is 5% */
public record Combat(int health, int damageMin, int damageMax, int defense, double criticalChance, int movement) {}
