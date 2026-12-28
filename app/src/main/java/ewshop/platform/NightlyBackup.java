package ewshop.platform;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Every night a copy of site.sqlite, in the folder {@code backups} beside it, with the number of builds in its name. A night that fails is in the
 * log, the older copies stay, and the site goes on.
 *
 * <p>The site never deletes a build. So when there are fewer than before, something went wrong, and the copies from before must not go. Once
 * visitors have saved as many new ones, the number hides the loss: for that the first copy of each month stays for a year.
 */
@Component
class NightlyBackup {
    private static final Logger LOG = LoggerFactory.getLogger(NightlyBackup.class);
    private static final int NIGHTS = 30;
    private static final int MONTHS = 12;
    /** Files with another name are not ours: a release puts some there too. */
    private static final Pattern NAME = Pattern.compile("site-(\\d{4}-\\d\\d)-\\d\\d-(\\d+)-builds\\.sqlite");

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
            int builds = check(partial);
            Path copy = folder.resolve("site-" + day + "-" + builds + "-builds.sqlite");
            Files.move(partial, copy, StandardCopyOption.ATOMIC_MOVE);
            deleteOldOnes(copy);
        } finally {
            Files.deleteIfExists(partial);
        }
    }

    /**
     * Not opened read-only: SQLite then checks less.
     *
     * @return the number of builds
     */
    private static int check(Path copy) {
        var database = JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + copy));
        List<String> problems = database.sql("PRAGMA integrity_check").query(String.class).list();
        if (!problems.equals(List.of("ok"))) {
            throw new IllegalStateException("The copy of site.sqlite is damaged: " + problems);
        }
        return database.sql("SELECT count(*) FROM tech_build").query(Integer.class).single();
    }

    private void deleteOldOnes(Path tonight) throws IOException {
        List<Path> nights;
        try (var files = Files.list(folder)) {
            nights = files.filter(file -> NAME.matcher(file.getFileName().toString()).matches()).sorted(Comparator.reverseOrder()).toList();
        }
        List<Path> withMore = nights.stream().filter(night -> buildsIn(night) > buildsIn(tonight)).toList();
        if (withMore.isEmpty()) {
            LOG.info("Backup: {}", tonight.getFileName());
        } else {
            LOG.warn("Backup: {}. There were more builds before, as in {}", tonight.getFileName(), withMore.getFirst().getFileName());
        }
        List<Path> firstOfMonths = firstOfMonths(nights);
        for (Path old : nights.stream().skip(NIGHTS).filter(night -> !withMore.contains(night) && !firstOfMonths.contains(night)).toList()) {
            Files.delete(old);
        }
    }

    /** @param nights the newest first, so the last one put in for a month is its first */
    private static List<Path> firstOfMonths(List<Path> nights) {
        var firsts = new LinkedHashMap<String, Path>();
        nights.forEach(night -> firsts.put(inName(night, "$1"), night));
        return firsts.values().stream().limit(MONTHS).toList();
    }

    private static int buildsIn(Path night) {
        return Integer.parseInt(inName(night, "$2"));
    }

    private static String inName(Path night, String part) {
        return NAME.matcher(night.getFileName().toString()).replaceFirst(part);
    }
}
