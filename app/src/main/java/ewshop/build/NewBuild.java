package ewshop.build;

import java.util.List;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** What a visitor sends to save a build. Postgres has no character U+0000, and a build with it could not go back to the old site. */
record NewBuild(@Nullable String name, @Nullable String selectedFaction, @Nullable List<@Nullable String> techIds) {
    private static final int MAX_TEXT = 128;
    private static final int MAX_TECHNOLOGIES = 512;

    /** The same build without stray spaces and empty entries, or an answer that says what is wrong. */
    NewBuild checked() {
        require(selectedFaction != null && !selectedFaction.isBlank(), "selectedFaction is required");
        require(techIds != null, "techIds is required");
        require(techIds.size() <= MAX_TECHNOLOGIES, "techIds must contain at most " + MAX_TECHNOLOGIES + " entries");
        require(techIds.stream().allMatch(key -> key != null && key.length() <= MAX_TEXT),
                "techIds entries must have at most " + MAX_TEXT + " characters");
        String trimmedName = name == null ? "" : name.strip();
        require(trimmedName.length() <= MAX_TEXT && selectedFaction.length() <= MAX_TEXT,
                "name and selectedFaction must have at most " + MAX_TEXT + " characters");
        require(Stream.concat(Stream.of(trimmedName, selectedFaction), techIds.stream()).noneMatch(text -> text.indexOf('\0') >= 0),
                "texts must not contain the character U+0000");
        return new NewBuild(trimmedName, selectedFaction.strip(),
                techIds.stream().map(String::strip).filter(key -> !key.isEmpty()).toList());
    }

    private static void require(boolean fine, String otherwise) {
        if (!fine) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, otherwise);
        }
    }
}
