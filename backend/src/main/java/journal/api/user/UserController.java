package journal.api.user;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.util.List;
import journal.SecurityConfig.*;
import journal.function.AccessControl;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.RegisterRequest;
import journal.model.organisation.UserAccount;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

/**
 * Handles user related requests in this case logging in and out, aswell as
 * creating new users.
 */
@RestController
@IsClinicAdmin 
@RequestMapping("/api/user")
public class UserController {

	private final AccessControl accessControl;
	private final SecurityContextRepository contextRepository;

	public UserController(AccessControl accessControl, SecurityContextRepository contextRep) {
		this.accessControl = accessControl;
		this.contextRepository = contextRep;
	}

	/**
	 * Returns information about the currently authenticated user.
	 *
	 * @param userData the authenticated user's session data injected by Spring
	 *                 Security
	 * @return a response containing the authenticated user's data, or
	 *         {@code 401 Unauthorized} if no user is authenticated
	 */
	@GetMapping("/me")
	ResponseEntity<UserAccount.UserData> me(@AuthenticationPrincipal UserAccount.UserData userData) {
		if (userData == null)
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		return ResponseEntity.ok(userData);
	}

	/**
	 * Authenticates a user and creates an authenticated security session.
	 *
	 * <p>
	 * The supplied credentials are validated against the stored user account.
	 * If authentication succeeds and the account is active, a Spring Security
	 * context is created and stored in the user's session.
	 *
	 * @param loginRequest contains the user's email and password
	 * @param request      the HTTP request used to access and update the user's
	 *                     session
	 * @param response     the HTTP response used when storing the security context
	 * @return a response containing the authenticated user's data if login
	 *         succeeds;
	 *         otherwise an appropriate HTTP error response
	 */
	@PostMapping("/login")
	ResponseEntity<UserAccount.UserData> logIn(
			@Valid @RequestBody LoginRequest loginRequest, HttpServletRequest request, HttpServletResponse response) {
		final UserAccount account;
		try {
			account = getUserAccount(loginRequest);
		} catch (IllegalArgumentException e) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		if (account == null) {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		}

		if (account.getState() != UserAccount.State.ACTIVE) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		UserAccount.UserData userData = account.getUserData();
		Authentication auth = UsernamePasswordAuthenticationToken.authenticated(
				userData,
				null,
				List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole().name())));

		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(auth);
		HttpSession existingSession = request.getSession(false);
		if (existingSession != null) {
			existingSession.removeAttribute(AccessControl.SCREEN_LOCKED_ATTR);
			request.changeSessionId();
		}
		contextRepository.saveContext(context, request, response);

		return ResponseEntity.ok(userData);
	}

	/**
	 * Logs out the current user and invalidates the active session.
	 *
	 * <p>
	 * The method clears the Spring Security context, invalidates the HTTP
	 * session, and removes the session cookie from the client.
	 *
	 * @param request  the current HTTP request
	 * @param response the HTTP response used to clear the session cookie
	 * @return a {@code 204 No Content} response when logout succeeds
	 */
	@PostMapping("/logout")
	ResponseEntity<Void> logOut(HttpServletRequest request, HttpServletResponse response) {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
		SecurityContextHolder.clearContext();
		SecurityContext emptyContext = SecurityContextHolder.createEmptyContext();
		contextRepository.saveContext(emptyContext, request, response);
		Cookie cookie = new Cookie("JSESSIONID", null);
		cookie.setPath("/");
		cookie.setHttpOnly(true);
		cookie.setSecure(request.isSecure());
		cookie.setMaxAge(0);
		response.addCookie(cookie);
		return ResponseEntity.noContent().build();
	}

	/**
	 * Creates a new user account within the authenticated user's clinic.
	 *
	 * <p>
	 * This endpoint is restricted to users with the Clinic Administrator role.
	 * The registration request is validated before the account is created.
	 *
	 * @param registerRequest contains the details of the account to be created
	 * @param userData        information about the authenticated Clinic
	 *                        Administrator performing the registration
	 * @return a response containing the created user's data if registration
	 *         succeeds;
	 *         otherwise an appropriate error response
	 */
	@PostMapping("/register")
	@IsClinicAdmin
	ResponseEntity<UserAccount.UserData> register(
			@Valid @RequestBody RegisterRequest registerRequest,
			@AuthenticationPrincipal UserAccount.UserData userData) {
		final UserAccount account;
		try {
			account = registerAccount(registerRequest, userData);
		} catch (Exception e) {
			return ResponseEntity.badRequest().build();
		}

		if (account != null) {
			return ResponseEntity.ok(account.getUserData());
		} else {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		}
	}

	public UserAccount getUserAccount(LoginRequest loginRequest) {
		return accessControl.logIn(loginRequest);
	}

	public UserAccount registerAccount(RegisterRequest registerRequest, UserAccount.UserData userData) {
		return accessControl.register(registerRequest, userData);
	}
}
