package journal;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import journal.model.organisation.UserAccount;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.hierarchicalroles.RoleHierarchy;
import org.springframework.security.access.hierarchicalroles.RoleHierarchyImpl;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

/**
 * Decides who may call the API. A request is checked in this order before a controller method runs:
 *
 * <ol>
 *   <li><b>HTTPS:</b> plain HTTP is redirected when {@code journal.security.require-https} is on.
 *   <li><b>Login:</b> everything under {@code /api/} except login needs a session, otherwise 401.
 *   <li><b>Screen lock:</b> {@link ScreenLockFilter} answers 423 while the screen is locked.
 *   <li><b>Role:</b> {@link IsFcp}, {@link IsClinicAdmin} or {@link IsSystemAdmin} on the controller,
 *       otherwise 403.
 * </ol>
 *
 * <p>A role does not say which clinic the user works at. The controllers therefore also call {@link
 * journal.function.AccessControl#checkAccess}, so a practitioner cannot open another clinic's patients
 * by changing the id in the URL.
 *
 * <p>Paths outside {@code /api/} are open, since the web app must load before the user can log in.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

	/** Only system administrators may call the annotated controller or method. */
	@Retention(RetentionPolicy.RUNTIME)
	@Target({ElementType.METHOD, ElementType.TYPE})
	@PreAuthorize("hasRole(T(journal.model.organisation.UserAccount$Role).SYSTEM_ADMIN.name())")
	public @interface IsSystemAdmin {}

	/** Only clinic administrators may call the annotated controller or method. */
	@Retention(RetentionPolicy.RUNTIME)
	@Target({ElementType.METHOD, ElementType.TYPE})
	@PreAuthorize("hasRole(T(journal.model.organisation.UserAccount$Role).CLINIC_ADMIN.name())")
	public @interface IsClinicAdmin {}

	/** Only foot care practitioners may, and clinic administrators through {@link #roleHierarchy}. */
	@Retention(RetentionPolicy.RUNTIME)
	@Target({ElementType.METHOD, ElementType.TYPE})
	@PreAuthorize("hasRole(T(journal.model.organisation.UserAccount$Role).FCP.name())")
	public @interface IsFcp {}

	/**
	 * Builds the chain of filters every request passes through.
	 *
	 * <p>CSRF tokens are turned off for the API. The session cookie is {@code SameSite=Strict} instead,
	 * so the browser does not send it with requests that come from another site.
	 */
	@Bean
	SecurityFilterChain filterChain(
			HttpSecurity http, @Value("${journal.security.require-https:true}") boolean requireHttps) throws Exception {
		if (requireHttps) {
			// Redirect plaintext HTTP traffic to HTTPS (except internal container healthchecks)
			// and advertise HSTS so browsers always stick to HTTPS.
			http.redirectToHttps(https ->
							https.requestMatchers(request -> !"/actuator/health".equals(request.getRequestURI())))
					.headers(headers -> headers.httpStrictTransportSecurity(
							hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31_536_000)));
		}
		http.authorizeHttpRequests(auth -> auth.requestMatchers("/api/user/login")
						.permitAll()
						.requestMatchers("/api/**")
						.authenticated()
						.anyRequest()
						.permitAll())
				.cors(Customizer.withDefaults())
				.csrf(csrf -> csrf.ignoringRequestMatchers("/api/**"))
				// Not logged in is 401, so the app can tell it apart from 403, logged in but not allowed.
				.exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
				.addFilterAfter(new ScreenLockFilter(), AuthorizationFilter.class);
		return http.build();
	}

	/** A clinic admin also works as a foot care practitioner, so {@link IsFcp} lets both in. */
	@Bean
	static RoleHierarchy roleHierarchy() {
		return RoleHierarchyImpl.withDefaultRolePrefix()
				.role(UserAccount.Role.CLINIC_ADMIN.name())
				.implies(UserAccount.Role.FCP.name())
				.build();
	}

	/** Keeps the logged-in user in the HTTP session, so the next request with the cookie is recognised. */
	@Bean
	public SecurityContextRepository securityContextRepository() {
		return new HttpSessionSecurityContextRepository();
	}
}
