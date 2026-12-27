package ewshop.platform;

import com.zaxxer.hikari.HikariDataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.JdbcTransactionManager;

/**
 * site.sqlite: what visitors save. Its beans are no default candidates, because the old database is still Spring's
 * default. Ask for them with {@code @Qualifier("site")}.
 */
@Configuration
class SiteDatabase {

    /** One connection: SQLite allows one writer, and a second connection only brings "database is locked". */
    @Bean(defaultCandidate = false)
    @Qualifier("site")
    HikariDataSource siteDataSource(@Value("${ewshop.site-data-file}") Path file) throws IOException {
        Files.createDirectories(file.toAbsolutePath().getParent());
        var dataSource = new HikariDataSource();
        dataSource.setPoolName("site");
        dataSource.setMaximumPoolSize(1);
        dataSource.setExceptionOverrideClassName(EvictOnBusy.class.getName());
        dataSource.setJdbcUrl("jdbc:sqlite:" + file
                + "?journal_mode=WAL&foreign_keys=true&busy_timeout=5000&jdbc.get_generated_keys=false");
        Flyway.configure().dataSource(dataSource).locations("classpath:db/site").load().migrate();
        return dataSource;
    }

    @Bean(defaultCandidate = false)
    @Qualifier("site")
    JdbcClient siteJdbcClient(@Qualifier("site") DataSource dataSource) {
        var template = new JdbcTemplate(dataSource);
        template.setExceptionTranslator(new SqliteExceptionTranslator());
        return JdbcClient.create(template);
    }

    /** Named, because {@code @Transactional} alone would use the old database's manager and never roll back here. */
    @Bean(defaultCandidate = false)
    JdbcTransactionManager siteTransactions(@Qualifier("site") DataSource dataSource) {
        return new JdbcTransactionManager(dataSource);
    }
}
