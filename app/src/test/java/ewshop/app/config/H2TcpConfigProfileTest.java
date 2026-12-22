package ewshop.app.config;

import org.h2.tools.Server;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

class H2TcpConfigProfileTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(H2TcpConfig.class);

    @Test
    void tcpServerIsNotStartedOutsideTheDevProfile() {
        contextRunner
                .withInitializer(context -> context.getEnvironment().setActiveProfiles("prod"))
                .run(context -> assertThat(context).doesNotHaveBean(Server.class));

        contextRunner
                .withInitializer(context -> context.getEnvironment().setActiveProfiles("staging"))
                .run(context -> assertThat(context).doesNotHaveBean(Server.class));

        contextRunner
                .run(context -> assertThat(context).doesNotHaveBean(Server.class));
    }
}
