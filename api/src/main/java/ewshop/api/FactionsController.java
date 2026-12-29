package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.BuildingRow;
import ewshop.domain.faction.Forms;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MajorFaction.Version;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.MinorFaction.Alliance;
import ewshop.domain.faction.MinorFaction.Temper;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.SameForAll;
import ewshop.domain.faction.UnitRow;
import ewshop.domain.faction.WinningOver;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class FactionsController {
    private final FactionsAnswer index;
    private final Forms forms;
    private final Map<String, ThingWithFiles<? extends Record>> byKey = new HashMap<>();

    FactionsController(GameData game, Codex codex) {
        index = new FactionsAnswer(game.majorFactions().stream().map(MajorLine::of).toList(),
                game.minorFactions().stream().map(MinorLine::of).toList(),
                game.minorFactions().stream().map(MinorFaction::temper).distinct().toList(), game.winningOver(),
                SameForAll.of(game.minorFactions()));
        forms = Forms.of(game.technologies(), game.cities(), game.things());
        game.majorFactions().forEach(faction -> byKey.put(faction.ref().key(), ThingWithFiles.of(faction, faction.ref(), codex)));
        game.minorFactions().forEach(faction -> byKey.put(faction.ref().key(), ThingWithFiles.of(faction, faction.ref(), codex)));
    }

    /** @param tempers how the minor factions meet strangers, in the order of those */
    record FactionsAnswer(List<MajorLine> major, List<MinorLine> minor, List<Temper> tempers, WinningOver winningOver, SameForAll sameForAll) {}

    /**
     * @param variantOf  the faction that it is a version of
     * @param startsWith the army of the first turn, and then the technologies that are known from it on
     * @param units      how many
     */
    record MajorLine(Ref ref, List<Piece> summary, String affinity, String archetype, String difficulty, Optional<Ref> variantOf,
                     List<Ref> startsWith, int units, int heroes) {
        static MajorLine of(MajorFaction faction) {
            return new MajorLine(faction.ref(), faction.summary(), faction.affinity(), faction.archetype(), faction.difficulty(),
                    faction.versions().stream().filter(Version::isTheOriginal).map(Version::faction).findFirst(),
                    Stream.concat(faction.startsWith().stream(), technologiesOf(faction)).toList(),
                    faction.units().size(), faction.heroes().size());
        }

        private static Stream<Ref> technologiesOf(MajorFaction faction) {
            return faction.traits().stream().flatMap(trait -> trait.gives().stream()).filter(given -> given.kind() == Kind.TECHNOLOGY);
        }
    }

    /**
     * What the table of all of them says.
     *
     * @param units       their names, for the search
     * @param unitClasses its units are forms of the same one, so in most cases there is one class
     */
    record MinorLine(Ref ref, List<Piece> summary, Ref temper, List<Alliance> alliance, List<Population> populations,
                     List<BuildingRow> buildings, List<Ref> units, List<Ref> unitClasses) {
        static MinorLine of(MinorFaction faction) {
            return new MinorLine(faction.ref(), faction.introduction(), faction.temper().ref(), faction.alliance(), faction.populations(),
                    faction.buildings(), faction.units().stream().map(UnitRow::ref).toList(), faction.units().stream().map(UnitRow::unitClass).distinct().toList());
        }
    }

    /** The way in: enough to choose one. */
    @GetMapping("/api/game/factions")
    FactionsAnswer factions() {
        return index;
    }

    /** For a comparison: the page of a faction says only of its own things that others have another form of them. */
    @GetMapping("/api/game/factions/forms")
    Forms forms() {
        return forms;
    }

    /** Everything that is only this faction's, a {@link MajorFaction} or a {@link MinorFaction}. */
    @GetMapping("/api/game/factions/{key}")
    ThingWithFiles<? extends Record> faction(@PathVariable String key) {
        return Optional.ofNullable(byKey.get(key))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has no faction with this key."));
    }
}
