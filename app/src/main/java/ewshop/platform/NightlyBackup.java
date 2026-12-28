package ewshop.platform;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Every night a copy of site.sqlite, in the folder {@code backups} beside it. A night that fails is in the log, the older copies stay, and the
 * site goes on.
 */
@Component
class NightlyBackup {
    private static final int NIGHTS = 30;

    private final JdbcClient site;
    private final Path folder;

    NightlyBackup(@Qualifier("site") JdbcClient site, @Value("${ewshop.site-data-file}") Path file) {
        this.site = site;
        folder = file.toAbsolutePath().resolveSibling("backups");
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "UTC")
    void tonight() throws IOException {
        make(LocalDate.now(ZoneOffset.UTC));
    }

    /** A build that is saved in the meantime waits for the one connection. 10,000 builds take less than a second. */
    void make(LocalDate day) throws IOException {
        Files.createDirectories(folder);
        Path partial = folder.resolve("site.partial");
        try {
            Files.deleteIfExists(partial);
            site.sql("VACUUM INTO :file").param("file", partial.toString()).update();
            check(partial);
            Files.move(partial, folder.resolve("site-" + day + ".sqlite"), StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(partial);
        }
        deleteOldOnes();
    }

    /** Not opened read-only: SQLite then checks less. */
    private static void check(Path copy) {
        var database = JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + copy));
        List<String> problems = database.sql("PRAGMA integrity_check").query(String.class).list();
        if (!problems.equals(List.of("ok"))) {
            throw new IllegalStateException("The copy of site.sqlite is damaged: " + problems);
        }
    }

    /** Only its own: a release puts files there too. */
    private void deleteOldOnes() throws IOException {
        var nights = new ArrayList<Path>();
        try (var files = Files.newDirectoryStream(folder, "site-????-??-??.sqlite")) {
            files.forEach(nights::add);
        }
        nights.sort(Comparator.reverseOrder());
        for (Path old : nights.stream().skip(NIGHTS).toList()) {
            Files.delete(old);
        }
    }
}
