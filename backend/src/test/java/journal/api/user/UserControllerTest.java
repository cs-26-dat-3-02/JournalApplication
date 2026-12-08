package journal.api.user;

import jakarta.servlet.http.Cookie;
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

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@Import(TestcontainersConfiguration.class)
class UserControllerTest {

	private static final String EMAIL = "test@testing.dk";
	private static final String PASSWORD = "password";
	private static final LoginRequest loginRequest = new LoginRequest(EMAIL, PASSWORD);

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

	private UserAccount mockAccount(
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
				15
		);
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

	@Test
	void logOut_invalidatesSessionClearsContextAndDeletesCookie() {
		MockHttpSession session = (MockHttpSession) request.getSession(true);
		UserAccount.UserData principal = mock(UserAccount.UserData.class);
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
				principal,
				null,
				List.of(new SimpleGrantedAuthority("ROLE_CLINIC_ADMIN"))
		));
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

	@Test
	void logOut_withoutExistingSession_returnsNoContent() {
		ResponseEntity<Void> result = controller.logOut(request, response);

		assertEquals(HttpStatus.NO_CONTENT, result.getStatusCode());
		assertNull(request.getSession(false));
		assertNotNull(response.getCookie("JSESSIONID"));
		assertEquals(0, response.getCookie("JSESSIONID").getMaxAge());
	}

	@Test
	void register_returnsOkWithCreatedUserData() {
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

	@Test
	void register_returnsNotFoundWhenAccountIsNull() {
		RegisterRequest registerRequest = sampleRegisterRequest();
		UserAccount.UserData caller = mock(UserAccount.UserData.class);
		doReturn(null).when(controller).registerAccount(registerRequest, caller);

		ResponseEntity<UserAccount.UserData> result = controller.register(registerRequest, caller);

		assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
		assertNull(result.getBody());
	}

	@Test
	void register_returnsBadRequestWhenRegistrationThrows() {
		RegisterRequest registerRequest = sampleRegisterRequest();
		UserAccount.UserData caller = mock(UserAccount.UserData.class);
		doThrow(new IllegalArgumentException("Role not allowed"))
				.when(controller).registerAccount(registerRequest, caller);

		ResponseEntity<UserAccount.UserData> result = controller.register(registerRequest, caller);

		assertEquals(HttpStatus.BAD_REQUEST, result.getStatusCode());
		assertNull(result.getBody());
	}
}
