package ewshop.domain;

import static java.util.stream.Collectors.toSet;

import ewshop.domain.codex.Facts;
import ewshop.domain.faction.CustomFaction;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.WinningOver;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quest.Group;
import ewshop.domain.quest.Quests;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import lombok.With;

/**
 * Everything the site knows about one version of the game. Read once at the start, never changed.
 *
 * @param codex    what only the Codex says
 * @param statusWords what a status does to a unit, in few words, by its key. A status that takes more to say is not there
 * @param approval what Approval is good for, what raises it and why it falls
 * @param noUseFor the yields that are worth nothing to a faction, by its key
 * @param oldBuildings what an old address of the Codex can name
 * @param oldHeroes the keys of all heroes that the old Codex had, also of those that nobody meets
 * @param leftOut the records and fields that could not be read, and why
 */
public record GameData(GameVersion version, @With Things things, Units units, Technologies technologies, Cities cities, Heroes heroes,
                       Equipment equipment, @With List<MajorFaction> majorFactions, List<MinorFaction> minorFactions, WinningOver winningOver,
                       CustomFaction customFaction, Treaties treaties, Winning winning, Quests quests, Facts codex, Map<String, String> statusWords,
                       @With Approval approval, Map<String, List<Yield.Kind>> noUseFor, List<OldBuilding> oldBuildings, List<String> oldHeroes,
                       List<String> leftOut) {

    /** Only everything together tells who owns a trait or a skill, what no player can reach, and who can have what changes Approval. */
    public GameData withOwnersAndReach() {
        GameData owned = withThings(things.withoutInLists(outOfReach()).ownedBy(Owners.of(this)));
        return owned.withThings(owned.things.ownedBy(Owners.ofPowers(owned))).withMajorFactions(FactionPowers.onTheirPages(owned)).withApproval(approval.forWhom(new WhoCanHave(this)));
    }

    /** Only what is known about a status tells whom its lines are about, and whether they are true. */
    public GameData inPlainWords() {
        return withThings(things.inPlainWords(codex.statuses())).withApproval(approval.inPlainWords());
    }

    /** Skills that no hero can learn, and quests of the tutorial, which is a game of its own. */
    private Set<Ref> outOfReach() {
        Set<Ref> learned = heroes.skills().stream().map(HeroSkill::ref).collect(toSet());
        return Stream.concat(
                things.byKey().values().stream().map(Thing::ref).filter(ref -> ref.kind() == Kind.HERO_SKILL && !learned.contains(ref)),
                quests.quests().stream().filter(quest -> quest.group().equals(Optional.of(Group.TUTORIAL))).map(Quest::ref)).collect(toSet());
    }
}
