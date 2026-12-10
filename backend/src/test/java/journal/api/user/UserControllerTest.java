package journal.api.user;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import jakarta.servlet.http.Cookie;
import java.time.LocalDate;
import java.util.List;
import journal.TestcontainersConfiguration;
import journal.function.AccessControl;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.RegisterRequest;
import journal.model.organisation.UserAccount;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

/**
 * Calls UserController directly, without a Spring context or a database. The controller is a Mockito
 * spy, so each test stubs getUserAccount and registerAccount, the two methods that would ask
 * AccessControl, and the session and cookies live in Spring's mock request and response. The
 * security context is cleared before every test.
 */
@Import(TestcontainersConfiguration.class)
class UserControllerTest {

	private UserController controller;
	private MockHttpServletRequest request;
	private MockHttpServletResponse response;

	@BeforeEach
	void setUp() {
		controller = spy(new UserController(new AccessControl(null, null), new HttpSessionSecurityContextRepository()));
		request = new MockHttpServletRequest();
		response = new MockHttpServletResponse();
		SecurityContextHolder.clearContext();
	}

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static final String EMAIL = "test@testing.dk";
	private static final String PASSWORD = "password";
	private static final LoginRequest LOGIN_REQUEST = new LoginRequest(EMAIL, PASSWORD);

	/**
	 * Makes getUserAccount return a mocked account for {@link #LOGIN_REQUEST}, as if AccessControl had
	 * found the user and accepted the password.
	 *
	 * @return the mocked account, so the test can compare against what the controller returns
	 */
	private UserAccount mockAccount(UserAccount.State state, UserAccount.Role role, UserAccount.UserData userData) {
		UserAccount account = mock(UserAccount.class);
		when(account.getState()).thenReturn(state);
		when(account.getRole()).thenReturn(role);
		when(account.getUserData()).thenReturn(userData);
		doReturn(account).when(controller).getUserAccount(LOGIN_REQUEST);
		return account;
	}

	/** A valid registration of the practitioner Anna Hansen, as a clinic administrator fills it in. */
	private RegisterRequest sampleRegisterRequest() {
		return new RegisterRequest(
				UserAccount.Role.FCP,
				"anna@fodklinik.dk",
				"SecurePass123!",
				"Anna",
				"Hansen",
				"Testergade 1",
				"12345678",
				LocalDate.of(1996, 8, 21),
				15);
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A login that matches no account fails without creating a session, so a visitor who is
	 * not a user never gets a session to continue in.
	 *
	 * <p>getUserAccount returns null for the login request. UserController.logIn must answer 404 Not
	 * Found with no body, and the request must still have no session.
	 */
	@Test
	void unknownCredentials() {
		doReturn(null).when(controller).getUserAccount(LOGIN_REQUEST);

		ResponseEntity<UserAccount.UserData> result = controller.logIn(LOGIN_REQUEST, request, response);

		assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
		assertNull(result.getBody());
		assertNull(request.getSession(false));
	}

	/**
	 * Purpose: An account that is not active cannot log in, even with the right password, so an
	 * employee who has been deactivated loses access at once.
	 *
	 * <p>Runs once for every account state except ACTIVE, today only INACTIVE, with a system
	 * administrator, the role with the most access. UserController.logIn must answer 401 Unauthorized
	 * and create no session.
	 */
	@ParameterizedTest
	@EnumSource(value = UserAccount.State.class, names = "ACTIVE", mode = EnumSource.Mode.EXCLUDE)
	void inactiveAccount(UserAccount.State state) {
		mockAccount(state, UserAccount.Role.SYSTEM_ADMIN, mock(UserAccount.UserData.class));

		ResponseEntity<UserAccount.UserData> result = controller.logIn(LOGIN_REQUEST, request, response);

		assertEquals(HttpStatus.UNAUTHORIZED, result.getStatusCode());
		assertNull(request.getSession(false));
	}

	/**
	 * Purpose: A successful login returns the user's own data, which the frontend uses to know who is
	 * logged in and which screens the role may see.
	 *
	 * <p>getUserAccount returns an active practitioner (FCP). UserController.logIn must answer 200 OK
	 * with exactly that account's UserData as the body.
	 */
	@Test
	void activeAccountLogin() {
		UserAccount account =
				mockAccount(UserAccount.State.ACTIVE, UserAccount.Role.FCP, mock(UserAccount.UserData.class));

		ResponseEntity<UserAccount.UserData> result = controller.logIn(LOGIN_REQUEST, request, response);

		assertNotNull(result.getBody());
		assertSame(result.getBody(), account.getUserData());
		assertEquals(HttpStatus.OK, result.getStatusCode());
	}

	/**
	 * Purpose: Login stores an authenticated security context in the session, so the next requests are
	 * recognised as this user and the role checks on the endpoints see the right role. Without it the
	 * user would be logged out again on the next request.
	 *
	 * <p>getUserAccount returns an active system administrator. After UserController.logIn the session
	 * must hold a SecurityContext under Spring's session key whose authentication is authenticated,
	 * has the user's UserData as principal, keeps no credentials, so the password does not live on in
	 * the session, and has the authority ROLE_SYSTEM_ADMIN.
	 */
	@Test
	void activeAccountCreatesValidSession() {
		UserAccount.UserData userData = mock(UserAccount.UserData.class);
		mockAccount(UserAccount.State.ACTIVE, UserAccount.Role.SYSTEM_ADMIN, userData);

		controller.logIn(LOGIN_REQUEST, request, response);

		MockHttpSession session = (MockHttpSession) request.getSession(false);
		assertNotNull(session, "a session should have been created");

		SecurityContext saved = (SecurityContext)
				session.getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
		assertNotNull(saved);

		Authentication auth = saved.getAuthentication();
		assertTrue(auth.isAuthenticated());
		assertSame(userData, auth.getPrincipal());
		assertNull(auth.getCredentials());
		assertTrue(auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_SYSTEM_ADMIN")));
	}

	/**
	 * Purpose: Logging in gives an existing session a new id, so a session id someone obtained before
	 * the login (session fixation) cannot be used to act as the user afterwards.
	 *
	 * <p>The request already has a session when an active system administrator logs in.
	 * UserController.logIn calls changeSessionId, so the session id afterwards must differ from the
	 * one before.
	 */
	@Test
	void existingSessionGetsNewSession() {
		mockAccount(UserAccount.State.ACTIVE, UserAccount.Role.SYSTEM_ADMIN, mock(UserAccount.UserData.class));
		String oldId = request.getSession(true).getId();

		controller.logIn(LOGIN_REQUEST, request, response);

		assertNotEquals(oldId, request.getSession(false).getId());
	}

	/**
	 * Purpose: {@code GET /api/user/me} answers 401 when nobody is logged in, which tells the frontend
	 * to show the login screen instead of an empty app.
	 *
	 * <p>The principal is null, as Spring passes it for a request without an authenticated session.
	 * UserController.me must answer 401 Unauthorized.
	 */
	@Test
	void meWithoutSession() {
		assertEquals(HttpStatus.UNAUTHORIZED, controller.me(null).getStatusCode());
	}

	/**
	 * Purpose: {@code GET /api/user/me} returns the logged-in user, so the frontend can restore who is
	 * logged in after a page reload without logging in again.
	 *
	 * <p>The principal is a UserData. UserController.me must answer 200 OK with that same object as
	 * the body.
	 */
	@Test
	void meReturnsPrincipal() {
		UserAccount.UserData userData = mock(UserAccount.UserData.class);

		ResponseEntity<UserAccount.UserData> result = controller.me(userData);

		assertEquals(HttpStatus.OK, result.getStatusCode());
		assertSame(userData, result.getBody());
	}

	/**
	 * Purpose: Logging out ends the login everywhere it is kept: the session, the security context and
	 * the browser's session cookie. If one of them survived, the next person at a shared clinic
	 * computer could continue as the previous user.
	 *
	 * <p>The request has a session and the security context holds an authenticated clinic
	 * administrator. UserController.logOut must answer 204 No Content with no body, invalidate the
	 * session, clear the context and send a JSESSIONID cookie for path {@code /} that is HttpOnly, has
	 * no value and max age 0, so the browser deletes it.
	 */
	@Test
	void logOutInvalidatesSessionClearsContextAndDeletesCookie() {
		MockHttpSession session = (MockHttpSession) request.getSession(true);
		UserAccount.UserData principal = mock(UserAccount.UserData.class);
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
				principal, null, List.of(new SimpleGrantedAuthority("ROLE_CLINIC_ADMIN"))));
		SecurityContextHolder.setContext(context);

		ResponseEntity<Void> result = controller.logOut(request, response);

		assertEquals(HttpStatus.NO_CONTENT, result.getStatusCode());
		assertNull(result.getBody());
		assertTrue(session.isInvalid());
		assertNull(SecurityContextHolder.getContext().getAuthentication());

		Cookie cookie = response.getCookie("JSESSIONID");
		assertNotNull(cookie);
		assertEquals("/", cookie.getPath());
		assertTrue(cookie.isHttpOnly());
		assertEquals(0, cookie.getMaxAge());
		assertNull(cookie.getValue());
	}

	/**
	 * Purpose: Logging out also works when the session is already gone, e.g. after it expired, so the
	 * frontend can always call logout without handling an error.
	 *
	 * <p>The request has no session. UserController.logOut must still answer 204 No Content, must not
	 * create a session and must still send the JSESSIONID cookie with max age 0.
	 */
	@Test
	void logOutWithoutExistingSessionReturnsNoContent() {
		ResponseEntity<Void> result = controller.logOut(request, response);

		assertEquals(HttpStatus.NO_CONTENT, result.getStatusCode());
		assertNull(request.getSession(false));
		assertNotNull(response.getCookie("JSESSIONID"));
		assertEquals(0, response.getCookie("JSESSIONID").getMaxAge());
	}

	/**
	 * Purpose: Registering a user returns the new user's data and not the caller's, so the
	 * administrator's screen shows the account that was just created.
	 *
	 * <p>A clinic administrator registers Anna Hansen, and registerAccount returns a new account.
	 * UserController.register must answer 200 OK with that account's UserData as the body.
	 */
	@Test
	void registerReturnsOkWithCreatedUserData() {
		RegisterRequest registerRequest = sampleRegisterRequest();
		UserAccount.UserData caller = mock(UserAccount.UserData.class);
		UserAccount.UserData createdUserData = mock(UserAccount.UserData.class);

		UserAccount createdAccount = mock(UserAccount.class);
		when(createdAccount.getUserData()).thenReturn(createdUserData);
		doReturn(createdAccount).when(controller).registerAccount(registerRequest, caller);

		ResponseEntity<UserAccount.UserData> result = controller.register(registerRequest, caller);

		assertEquals(HttpStatus.OK, result.getStatusCode());
		assertSame(createdUserData, result.getBody());
	}

	/**
	 * Purpose: If registration creates no account, the controller says so with 404 instead of
	 * answering 200 with an empty body that the frontend would take as success.
	 *
	 * <p>registerAccount returns null for Anna Hansen's registration. AccessControl.register never
	 * does that today, so this covers the controller's fallback. UserController.register must answer
	 * 404 Not Found with no body.
	 */
	@Test
	void registerReturnsNotFoundWhenAccountIsNull() {
		RegisterRequest registerRequest = sampleRegisterRequest();
		UserAccount.UserData caller = mock(UserAccount.UserData.class);
		doReturn(null).when(controller).registerAccount(registerRequest, caller);

		ResponseEntity<UserAccount.UserData> result = controller.register(registerRequest, caller);

		assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
		assertNull(result.getBody());
	}

	/**
	 * Purpose: A registration that is rejected answers 400, so the administrator learns that the input
	 * was wrong instead of getting a server error.
	 *
	 * <p>registerAccount throws IllegalArgumentException("Role not allowed"). UserController.register
	 * catches it itself, without ApiExceptionHandler, and must answer 400 Bad Request with no body.
	 */
	@Test
	void registerReturnsBadRequestWhenRegistrationThrows() {
		RegisterRequest registerRequest = sampleRegisterRequest();
		UserAccount.UserData caller = mock(UserAccount.UserData.class);
		doThrow(new IllegalArgumentException("Role not allowed"))
				.when(controller)
				.registerAccount(registerRequest, caller);

		ResponseEntity<UserAccount.UserData> result = controller.register(registerRequest, caller);

		assertEquals(HttpStatus.BAD_REQUEST, result.getStatusCode());
		assertNull(result.getBody());
	}
}
