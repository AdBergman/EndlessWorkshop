package ewshop.config;

import static org.assertj.core.api.Assertions.assertThat;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ServerMemoryMetricsTest {
    @TempDir Path folder;

    private final SimpleMeterRegistry metrics = new SimpleMeterRegistry();

    @Test
    void usedIsWhatNoProgramCouldStillGet() throws IOException {
        Path file = Files.writeString(folder.resolve("meminfo"), """
                MemTotal:            900 kB
                MemFree:              50 kB
                MemAvailable:        300 kB
                SwapCached:            7 kB
                SwapTotal:          2000 kB
                SwapFree:           1900 kB
                """);

        new ServerMemoryMetrics(file).bindTo(metrics);

        assertThat(metrics.get("server.memory.total").gauge().value()).isEqualTo(900 * 1024);
        assertThat(metrics.get("server.memory.used").gauge().value()).isEqualTo(600 * 1024);
        assertThat(metrics.get("server.swap.used").gauge().value()).isEqualTo(100 * 1024);
    }

    @Test
    void whereTheFileDoesNotExistThereIsNoSuchMetric() {
        new ServerMemoryMetrics(folder.resolve("meminfo")).bindTo(metrics);

        assertThat(metrics.getMeters()).isEmpty();
    }
}
