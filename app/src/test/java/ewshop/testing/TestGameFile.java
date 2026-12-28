package ewshop.testing;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.springframework.boot.test.util.TestPropertyValues;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

/** A small game data file with invented contents, made from the SQL in {@code src/test/resources/game-data}. */
public class TestGameFile implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        TestPropertyValues.of("ewshop.game-data-file=" + create()).applyTo(context);
    }

    public static Path create() {
        try {
            Path folder = Files.createDirectories(Path.of("target", "test-data"));
            Path file = folder.resolve("game-" + UUID.randomUUID() + ".sqlite");
            var resources = new PathMatchingResourcePatternResolver();
            var scripts = new ResourceDatabasePopulator(resources.getResource("classpath:game-data/schema.sql"));
            for (var rows : resources.getResources("classpath:game-data/*.sql")) {
                if (!"schema.sql".equals(rows.getFilename())) {
                    scripts.addScript(rows);
                }
            }
            scripts.execute(new DriverManagerDataSource("jdbc:sqlite:" + file));
            return file;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** For a test of how the site reads another file than the usual one. */
    public static void change(Path file, String sql, Object... values) {
        JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + file)).sql(sql).params(values).update();
    }
}
