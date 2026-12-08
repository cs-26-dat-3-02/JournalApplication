package journal.api;

import java.util.List;
import journal.model.organisation.UserAccount;
import journal.repository.UserRepository;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

/** Builds authenticated MockMvc sessions matching {@code UserController.logIn}. */
final class TestSessions {

	private TestSessions() {}

	/** Session logged in as the dev-seeded clinic admin (Bruger Brugersen, clinic 1). */
	static MockHttpSession clinicAdmin(UserRepository users) {
		UserAccount account = users.findByEmail("bruger@kliniknavn.dk").orElseThrow();
		return forUser(account);
	}

	static MockHttpSession forUser(UserAccount account) {
		Authentication auth = UsernamePasswordAuthenticationToken.authenticated(
				account.getUserData(),
				null,
				List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole().name())));
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(auth);
		MockHttpSession session = new MockHttpSession();
		session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
		return session;
	}
}
