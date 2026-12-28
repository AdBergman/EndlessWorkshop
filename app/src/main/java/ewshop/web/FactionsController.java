package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MajorFaction.Version;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.MinorFaction.Alliance;
import ewshop.core.faction.Population;
import ewshop.core.faction.WinningOver;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class FactionsController {
    private final FactionsAnswer index;
    private final Map<String, Record> byKey = new HashMap<>();

    FactionsController(GameData game) {
        index = new FactionsAnswer(game.majorFactions().stream().map(MajorLine::of).toList(),
                game.minorFactions().stream().map(MinorLine::of).toList(), game.winningOver());
        game.majorFactions().forEach(faction -> byKey.put(faction.ref().key(), faction));
        game.minorFactions().forEach(faction -> byKey.put(faction.ref().key(), faction));
    }

    record FactionsAnswer(List<MajorLine> major, List<MinorLine> minor, WinningOver winningOver) {}

    /**
     * @param variantOf the faction that it is a version of
     * @param units     how many
     */
    record MajorLine(Ref ref, List<Piece> summary, String affinity, String archetype, String difficulty, Optional<Ref> variantOf,
                     int units, int heroes) {
        static MajorLine of(MajorFaction faction) {
            return new MajorLine(faction.ref(), faction.summary(), faction.affinity(), faction.archetype(), faction.difficulty(),
                    faction.versions().stream().filter(Version::isTheOriginal).map(Version::faction).findFirst(),
                    faction.units().size(), faction.heroes().size());
        }
    }

    record MinorLine(Ref ref, List<Piece> summary, Ref temper, List<Alliance> alliance, List<Ref> populations, int units, int heroes) {
        static MinorLine of(MinorFaction faction) {
            return new MinorLine(faction.ref(), faction.introduction(), faction.temper(), faction.alliance(),
                    faction.populations().stream().map(Population::ref).toList(), faction.units().size(), faction.heroes().size());
        }
    }

    /** The way in: enough to choose one. */
    @GetMapping("/api/game/factions")
    FactionsAnswer factions() {
        return index;
    }

    /** Everything that is only this faction's, a {@link MajorFaction} or a {@link MinorFaction}. */
    @GetMapping("/api/game/factions/{key}")
    Record faction(@PathVariable String key) {
        return Optional.ofNullable(byKey.get(key))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has no faction with this key."));
    }
}
