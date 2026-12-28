package ewshop.core;

import ewshop.core.codex.Facts;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.WinningOver;
import ewshop.core.quest.Quests;
import java.util.List;
import java.util.Map;

/**
 * Everything the site knows about one version of the game. Read once at the start, never changed.
 *
 * @param codex    what only the Codex says
 * @param statusWords what a status does to a unit, in few words, by its key. A status that takes more to say is not there
 * @param approval what Approval is good for, and why it falls
 * @param noUseFor the yields that are worth nothing to a faction, by its key
 * @param oldBuildings what an old address of the Codex can name
 * @param oldHeroes the keys of all heroes that the old Codex had, also of those that nobody meets
 * @param leftOut the records and fields that could not be read, and why
 */
public record GameData(GameVersion version, Things things, Units units, Technologies technologies, Cities cities, Heroes heroes,
                       Equipment equipment, List<MajorFaction> majorFactions, List<MinorFaction> minorFactions, WinningOver winningOver,
                       Treaties treaties, Winning winning, Quests quests, Facts codex, Map<String, String> statusWords,
                       Approval approval, Map<String, List<Yield.Kind>> noUseFor, List<OldBuilding> oldBuildings, List<String> oldHeroes,
                       List<String> leftOut) {}
