package teiin;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/** テストは手元の db コンテナを使わず、毎回まっさらな PostgreSQL を立てる（worktree を並べても互いに触らない）。 */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    /** compose.yaml の db と同じ版にそろえる（ずれると tests/postgres-version.test.ts が落ちる）。 */
    static final String POSTGRES_IMAGE = "postgres:19-alpine";

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(DockerImageName.parse(POSTGRES_IMAGE));
    }
}
