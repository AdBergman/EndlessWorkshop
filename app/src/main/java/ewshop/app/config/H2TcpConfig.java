package ewshop.app.config;

import org.h2.tools.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.sql.SQLException;

/**
 * Opens the in-memory H2 database to external tools over TCP. Development only:
 * the server accepts remote connections, so no deployed profile may start it.
 */
@Configuration
@Profile("dev")
public class H2TcpConfig {

    @Value("${h2.tcp.url:jdbc:h2:tcp://localhost:9092/mem:ewshop}")
    private String tcpUrl;

    @Bean
    public Server h2TcpServer() throws SQLException {
        // start the TCP server for external tools (IntelliJ, DBeaver, etc)
        return Server.createTcpServer("-tcp", "-tcpAllowOthers", "-tcpPort", "9092").start();
    }
}
