package ewshop.config;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.binder.MeterBinder;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.function.Supplier;
import org.springframework.stereotype.Component;

/** The memory of the whole server. Java knows only the limit of its container, but this file of Linux tells about the machine there too. */
@Component
class ServerMemoryMetrics implements MeterBinder {
    private final Path file;

    ServerMemoryMetrics() {
        this(Path.of("/proc/meminfo"));
    }

    ServerMemoryMetrics(Path file) {
        this.file = file;
    }

    @Override
    public void bindTo(MeterRegistry registry) {
        if (!Files.isReadable(file)) return; // not Linux
        gauge("server.memory.total", () -> bytes("MemTotal"), registry);
        gauge("server.memory.used", () -> bytes("MemTotal") - bytes("MemAvailable"), registry);
        gauge("server.swap.used", () -> bytes("SwapTotal") - bytes("SwapFree"), registry);
    }

    private static void gauge(String name, Supplier<Number> value, MeterRegistry registry) {
        Gauge.builder(name, value).baseUnit("bytes").register(registry);
    }

    private double bytes(String name) {
        try {
            return Files.readAllLines(file).stream().filter(line -> line.startsWith(name + ":"))
                    .mapToDouble(line -> Long.parseLong(line.replaceAll("\\D", "")) * 1024.0).findFirst().orElse(Double.NaN);
        } catch (IOException unreadable) {
            return Double.NaN; // a gap in the graph, never a 0
        }
    }
}
