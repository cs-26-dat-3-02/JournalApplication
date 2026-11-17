package journal;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
class BackendApplicationTests {

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: The whole application starts against a real Postgres, so a broken configuration, a
	 * missing property or an entity that does not match the schema fails here instead of at deploy.
	 *
	 * <p>Hibernate runs with ddl-auto=validate, so starting also checks every entity against the tables
	 * Flyway created. The test passes if startup throws nothing.
	 */
	@Test
	void contextLoads() {}
}
