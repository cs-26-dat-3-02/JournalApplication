package journal.api;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Opens the API in the dev profile until login is built; {@link journal.function.AccessControl}
 * then acts as {@code journal.dev.user-id}. Other profiles keep Spring Security's default, which
 * requires login for everything.
 */
@Configuration
@Profile("dev")
public class DevSecurityConfig {

	@Bean
	SecurityFilterChain devSecurity(HttpSecurity http) throws Exception {
		// TODO: #21 (accesscontrol) delete this class when login works, so dev uses the real security
		return http.authorizeHttpRequests(a -> a.anyRequest().permitAll())
				.csrf(AbstractHttpConfigurer::disable)
				.cors(Customizer.withDefaults())
				.build();
	}
}
