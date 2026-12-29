package ewshop.testing;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import tools.jackson.core.util.DefaultIndenter;
import tools.jackson.core.util.DefaultPrettyPrinter;
import tools.jackson.core.util.Separators;
import tools.jackson.databind.json.JsonMapper;

/**
 * The agreement with the frontend. The answer for the invented game file is kept in {@code frontend/src/game/answers} as a typed constant:
 * TypeScript fails when the answer no longer fits its type, and the frontend's tests use the same constant.
 */
public final class AnswerFile {
    private static final Path FOLDER = Path.of("..", "frontend", "src", "game", "answers");
    private static final DefaultIndenter TWO_SPACES = new DefaultIndenter("  ", "\n");
    private static final DefaultPrettyPrinter PRETTY = new DefaultPrettyPrinter(Separators.createDefaultInstance()
            .withObjectNameValueSpacing(Separators.Spacing.AFTER)).withObjectIndenter(TWO_SPACES).withArrayIndenter(TWO_SPACES);

    private AnswerFile() {}

    /** @param type the name of the answer's type in {@code types.ts} */
    public static void isUpToDate(String name, String type, String json) throws IOException {
        isUpToDate(name, type, "types", json);
    }

    /** @param types the file in {@code frontend/src/game} that has the type */
    public static void isUpToDate(String name, String type, String types, String json) throws IOException {
        Path file = FOLDER.resolve(name + ".ts");
        String content = """
                import type { %s } from "../%s";

                /** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
                export const %s: %s = %s;
                """.formatted(type, types, name, type, pretty(json));
        if (Boolean.getBoolean("answers.update")) {
            Files.createDirectories(FOLDER);
            Files.writeString(file, content);
        }
        assertThat(file).as("The answer has changed. If that is meant, adapt frontend/src/game/" + types + ".ts, run the backend tests once"
                + " with -Danswers.update=true, and commit what they write").content().isEqualTo(content);
    }

    private static String pretty(String json) {
        var mapper = JsonMapper.shared();
        return mapper.writer().with(PRETTY).writeValueAsString(mapper.readTree(json));
    }
}
