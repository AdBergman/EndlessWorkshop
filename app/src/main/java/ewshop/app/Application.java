package ewshop.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "ewshop")
public class Application {
    // Keep the conventional public Spring Boot entry point for launch tooling.
    @SuppressWarnings("UnnecessaryModifier")
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
