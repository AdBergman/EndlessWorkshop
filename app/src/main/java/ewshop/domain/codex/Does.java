package ewshop.domain.codex;

import ewshop.domain.CamelCase;

/** What an ability does in a battle, as a player would ask for it. */
public enum Does {
    DAMAGE,
    HEAL,
    SHIELD,
    PUSH,
    TELEPORT,
    SUMMON,
    /** It puts one on, or brings one to more units. */
    GIVES_STATUS,
    /** From others. That it ends what it gave itself does not count. */
    TAKES_STATUS_AWAY;

    /** The word for it in answers. */
    @Override
    public String toString() {
        return CamelCase.of(this);
    }
}
