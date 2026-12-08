package journal.api.user;

import journal.TestcontainersConfiguration;
import journal.function.AccessControl;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.UserAccount;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import org.springframework.context.annotation.Import;

@Import(TestcontainersConfiguration.class)
class UserControllerLoginTest {

	private static final String EMAIL = "test@testing.dk";
	private static final String PASSWORD = "password";
	private static final LoginRequest loginRequest = new LoginRequest(EMAIL, PASSWORD);

	private UserController controller;
	private MockHttpServletRequest request;
	private MockHttpServletResponse response;

	@BeforeEach
	void setUp() {
		controller = spy(new UserController(new AccessControl(null, null, null), new HttpSessionSecurityContextRepository()));
		request = new MockHttpServletRequest();
		response = new MockHttpServletResponse();
		SecurityContextHolder.clearContext();
	}

	private UserAccount mockAccount (
		UserAccount.State state,
		UserAccount.Role role,
		UserAccount.UserData userData
	) {
		UserAccount account = mock(UserAccount.class);
		when(account.getState()).thenReturn(state);
		when(account.getRole()).thenReturn(role);
		when(account.getUserData()).thenReturn(userData);
		doReturn(account).when(controller).getUserAccount(loginRequest);
		return account;
	}

	@Test
	void unknownCredentials() {
		doReturn(null).when(controller).getUserAccount(loginRequest);

		ResponseEntity<UserAccount.UserData> result =
			controller.logIn(loginRequest, request, response);

		assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
		assertNull(result.getBody());
		assertNull(request.getSession(false));
	}

	@ParameterizedTest
	@EnumSource(value = UserAccount.State.class, names = "ACTIVE", mode = EnumSource.Mode.EXCLUDE)
	void inactiveAccount(UserAccount.State state) {
		mockAccount(state, UserAccount.Role.SYSTEM_ADMIN, mock(UserAccount.UserData.class));

		ResponseEntity<UserAccount.UserData> result =
			controller.logIn(loginRequest, request, response);

		assertEquals(HttpStatus.UNAUTHORIZED, result.getStatusCode());
		assertNull(request.getSession(false));
	}

	@Test
	void activeAccountLogin() {
		UserAccount account = mockAccount(UserAccount.State.ACTIVE, UserAccount.Role.FCP, mock(UserAccount.UserData.class));

		ResponseEntity<UserAccount.UserData> result =
			controller.logIn(loginRequest, request, response);

		assertNotNull(result.getBody());
		assertSame(result.getBody(), account.getUserData());
		assertEquals(HttpStatus.OK, result.getStatusCode());
	}

	@Test
	void activeAccount_validSession() {
		UserAccount.UserData userData = mock(UserAccount.UserData.class);
		mockAccount(UserAccount.State.ACTIVE, UserAccount.Role.SYSTEM_ADMIN, userData);

		controller.logIn(loginRequest, request, response);

		MockHttpSession session = (MockHttpSession) request.getSession(false);
		assertNotNull(session, "a session should have been created");

		SecurityContext saved = (SecurityContext) session.getAttribute(
			HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
		assertNotNull(saved);

		Authentication auth = saved.getAuthentication();
		assertTrue(auth.isAuthenticated());
		assertSame(userData, auth.getPrincipal());
		assertNull(auth.getCredentials());
		assertTrue(auth.getAuthorities().stream()
			.anyMatch(a -> a.getAuthority().equals("ROLE_SYSTEM_ADMIN")));
	}

	@Test
	void existingSession_getNewSession() {
		mockAccount(UserAccount.State.ACTIVE, UserAccount.Role.SYSTEM_ADMIN, mock(UserAccount.UserData.class));
		String oldId = request.getSession(true).getId();

		controller.logIn(loginRequest, request, response);

		assertNotEquals(oldId, request.getSession(false).getId());
	}

	@Test
	void me_withoutSession() {
		assertEquals(HttpStatus.UNAUTHORIZED, controller.me(null).getStatusCode());
	}

	@Test
	void me_returnsPrincipal() {
		UserAccount.UserData userData = mock(UserAccount.UserData.class);

		ResponseEntity<UserAccount.UserData> result = controller.me(userData);

		assertEquals(HttpStatus.OK, result.getStatusCode());
		assertSame(userData, result.getBody());
	}
}
