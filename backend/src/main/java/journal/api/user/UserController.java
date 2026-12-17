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

@RestController
@RequestMapping("/api/user")
public class UserController {

	private final AccessControl accessControl;
	private final SecurityContextRepository contextRepository;

	public UserController(AccessControl accessControl, SecurityContextRepository contextRep) {
		this.accessControl = accessControl;
		this.contextRepository = contextRep;
	}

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

	@GetMapping("/me")
	ResponseEntity<UserAccount.UserData> me(@AuthenticationPrincipal UserAccount.UserData userData) {
		if (userData == null)
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		return ResponseEntity.ok(userData);
	}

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

	public UserAccount registerAccount(RegisterRequest loginRequest, UserAccount.UserData userData) {
		return accessControl.register(loginRequest, userData);
	}
}
