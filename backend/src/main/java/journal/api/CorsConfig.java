package journal.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Lets the Expo dev server (another port, so another origin) call the API. Not needed when the
 * backend serves the web export itself, so the list is empty unless configured.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

	private final String[] origins;

	public CorsConfig(@Value("${journal.cors.allowed-origins:}") String[] origins) {
		this.origins = origins;
	}

	@Override
	public void addCorsMappings(CorsRegistry registry) {
		if (origins.length > 0) {
			registry.addMapping("/api/**")
					.allowedOriginPatterns(origins)
					.allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE")
					.allowCredentials(true);
		}
	}
}
