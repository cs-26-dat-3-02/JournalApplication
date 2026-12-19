package journal.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import journal.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

/**
 * Verifies the production transport-security settings on a real embedded
 * servlet container:
 * redirecting plaintext HTTP traffic to HTTPS, trusting
 * {@code X-Forwarded-Proto: https} from the
 * reverse proxy, advertising HSTS, setting the {@code Secure} flag on the
 * session cookie, and
 * keeping {@code /actuator/health} reachable over plain HTTP for container
 * healthchecks.
 */
@SpringBootTest(
		webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
		properties = {
			"journal.security.require-https=true",
			"server.servlet.session.cookie.secure=true",
		})
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class TransportSecurityTest {

	@LocalServerPort
	private int port;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private final HttpClient client =
			HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();

	private URI uri(String path) {
		return URI.create("http://localhost:" + port + path);
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Plaintext HTTP API calls must be redirected to HTTPS when transport
	 * enforcement is
	 * enabled, so patient data and credentials are never accepted over an
	 * unencrypted connection.
	 *
	 * <p>
	 * Sends {@code GET /api/user/me} as plaintext HTTP on standard port 80 (via
	 * {@code X-Forwarded-Proto: http} and {@code X-Forwarded-Port: 80}, matching
	 * the reverse-proxy
	 * path) without following redirects. The backend must reply with 302 Found
	 * pointing to
	 * {@code https://localhost/api/user/me}.
	 */
	@Test
	void plainHttpApiRequestRedirectsToHttps() throws Exception {
		HttpRequest request = HttpRequest.newBuilder(uri("/api/user/me"))
				.header("X-Forwarded-Proto", "http")
				.header("X-Forwarded-Port", "80")
				.GET()
				.build();

		HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

		assertThat(response.statusCode()).isEqualTo(302);
		assertThat(response.headers().firstValue("Location"))
				.isPresent()
				.get()
				.isEqualTo("https://localhost/api/user/me");
	}

	/**
	 * Purpose: Requests terminated over TLS by the Caddy reverse proxy must be
	 * recognised as HTTPS,
	 * reach the API instead of looping on redirects, and return an HSTS header.
	 *
	 * <p>
	 * Sends {@code GET /api/user/me} with {@code X-Forwarded-Proto: https}. Because
	 * no session
	 * exists, the API must answer 401 Unauthorized (not 302) and include a
	 * {@code Strict-Transport-Security} header with {@code max-age=31536000} and
	 * {@code includeSubDomains}.
	 */
	@Test
	void forwardedHttpsRequestReachesApiWithHstsHeader() throws Exception {
		HttpRequest request = HttpRequest.newBuilder(uri("/api/user/me"))
				.header("X-Forwarded-Proto", "https")
				.GET()
				.build();

		HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

		assertThat(response.statusCode()).isEqualTo(401);
		assertThat(response.headers().firstValue("Strict-Transport-Security"))
				.isPresent()
				.get()
				.asString()
				.contains("max-age=31536000")
				.contains("includeSubDomains");
	}

	/**
	 * Purpose: Logging in over HTTPS must issue a session cookie restricted to
	 * encrypted
	 * connections, inaccessible to client-side scripts, and limited to same-site
	 * requests.
	 *
	 * <p>
	 * Posts the seeded system administrator credentials to {@code /api/user/login}
	 * with
	 * {@code X-Forwarded-Proto: https}. The response must return 200 OK and include
	 * a
	 * {@code Set-Cookie} header for {@code JSESSIONID} containing {@code Secure},
	 * {@code HttpOnly}, and {@code SameSite=Strict}.
	 */
	@Test
	void loginOverHttpsSetsSecureHttpOnlyStrictSessionCookie() throws Exception {
		HttpRequest request = HttpRequest.newBuilder(uri("/api/user/login"))
				.header("X-Forwarded-Proto", "https")
				.header("Content-Type", "application/json")
				.POST(HttpRequest.BodyPublishers.ofString(
						"{\"email\":\"system@innowell.dk\",\"password\":\"Test1234!\"}"))
				.build();

		HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

		System.out.println("Login status: " + response.statusCode());
		System.out.println("Login body: " + response.body());

		assertThat(response.statusCode()).isEqualTo(200);
		List<String> setCookies = response.headers().allValues("Set-Cookie");
		assertThat(setCookies)
				.anySatisfy(cookie -> assertThat(cookie)
						.contains("JSESSIONID=")
						.containsIgnoringCase("Secure")
						.containsIgnoringCase("HttpOnly")
						.containsIgnoringCase("SameSite=Strict"));
	}

	/**
	 * Purpose: Internal container healthchecks probe {@code /actuator/health} over
	 * plain HTTP on
	 * the Docker network and must still receive 200 OK when HTTPS redirection is
	 * enabled.
	 *
	 * <p>
	 * Sends {@code GET /actuator/health} without {@code X-Forwarded-Proto}. The
	 * backend must
	 * answer 200 OK rather than redirecting to HTTPS.
	 */
	@Test
	void healthEndpointAllowsPlainHttp() throws Exception {
		HttpRequest request =
				HttpRequest.newBuilder(uri("/actuator/health")).GET().build();

		HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

		assertThat(response.statusCode()).isEqualTo(200);
	}
}
