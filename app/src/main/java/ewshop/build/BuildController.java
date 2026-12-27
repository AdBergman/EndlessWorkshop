package ewshop.build;

import ewshop.core.GameData;
import ewshop.core.OldTechnologies;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/builds")
class BuildController {
    /** Far above normal use. It keeps a script from filling the disk. */
    private static final int MAX_BUILDS_PER_DAY = 1000;

    private final SavedBuilds builds;
    private final OldTechnologies technologies;

    BuildController(SavedBuilds builds, GameData game) {
        this.builds = builds;
        this.technologies = OldTechnologies.of(game);
    }

    @PostMapping
    SavedBuild save(@RequestBody NewBuild request) {
        NewBuild build = request.checked();
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MILLIS);
        if (builds.countSince(now.toLocalDate()) >= MAX_BUILDS_PER_DAY) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many builds were saved today. Try again tomorrow.");
        }
        var saved = new SavedBuild(UUID.randomUUID(), build.name(), build.selectedFaction(), build.techIds(), now);
        builds.add(saved);
        return saved;
    }

    @GetMapping("/{uuid}")
    OpenedBuild find(@PathVariable UUID uuid) {
        return builds.find(uuid).map(build -> OpenedBuild.of(build, technologies)).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "There is no saved build with this link."));
    }
}
