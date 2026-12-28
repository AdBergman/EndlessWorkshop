package ewshop.core;

import ewshop.core.codex.Facts;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.WinningOver;
import ewshop.core.quest.Quests;
import java.util.List;
import java.util.Map;
import lombok.With;

/**
 * Everything the site knows about one version of the game. Read once at the start, never changed.
 *
 * @param codex    what only the Codex says
 * @param noUseFor the yields that are worth nothing to a faction, by its key
 * @param oldBuildings what an old address of the Codex can name
 * @param oldHeroes the keys of all heroes that the old Codex had, also of those that nobody meets
 * @param leftOut the records and fields that could not be read, and why
 */
public record GameData(GameVersion version, @With Things things, Units units, Technologies technologies, Cities cities, Heroes heroes,
                       Equipment equipment, List<MajorFaction> majorFactions, List<MinorFaction> minorFactions, WinningOver winningOver,
                       Treaties treaties, Winning winning, Quests quests, Facts codex, Map<String, List<Yield.Kind>> noUseFor,
                       List<OldBuilding> oldBuildings, List<String> oldHeroes, List<String> leftOut) {

    /** With the faction of every thing that has one. Only everything together tells who owns a trait or a skill. */
    public GameData withOwners() {
        return withThings(things.ownedBy(Owners.of(this)));
    }
}
