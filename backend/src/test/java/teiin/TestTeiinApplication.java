package teiin;

import org.springframework.boot.SpringApplication;

/** 手元に db が無くても、Testcontainers の PostgreSQL で API を立てて触る入口（`./gradlew bootTestRun`）。 */
public class TestTeiinApplication {

    public static void main(String[] args) {
        SpringApplication.from(TeiinApplication::main)
                .with(TestcontainersConfiguration.class)
                .run(args);
    }
}
