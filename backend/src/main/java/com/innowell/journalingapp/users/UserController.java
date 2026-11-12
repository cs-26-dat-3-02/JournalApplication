package com.innowell.journalingapp.users;

import java.util.List;
import com.innowell.journalingapp.config.SecurityConfig.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import journal.model.organisation.OrgAddress;
import journal.model.organisation.UserAccount;
import journal.function.AccessControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/user/")
class UserController {

	private final SecurityContextRepository contextRepository =
		new HttpSessionSecurityContextRepository();

	@PostMapping("/login")
	ResponseEntity<UserAccount.UserData> logIn(
		@RequestParam String email,
		@RequestParam String password,
		HttpServletRequest request,
		HttpServletResponse response
	) {
		final UserAccount account = getUserAccount(email, password);

		if (account == null) {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		} else if (account.getState() != UserAccount.State.ACTIVE) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		UserAccount.UserData userData = account.getUserData();
		Authentication auth = UsernamePasswordAuthenticationToken.authenticated(
			userData,
			null,
			List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole().name()))
		);

		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(auth);
		if (request.getSession(false) != null) {
			request.changeSessionId();
		}
		contextRepository.saveContext(context, request, response);

		return ResponseEntity.ok(userData);
	}

	@PutMapping("/register")
	@IsClinicAdmin
	ResponseEntity<UserAccount.UserData> register(
		@RequestParam String email,
		@RequestParam String password,
		HttpServletRequest request
	) {
		final HttpSession session = request.getSession();
		final SecurityContext context = (SecurityContext) session.getAttribute(
			HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY
		);

		final UserAccount.UserData userData;
		try {
			userData = (UserAccount.UserData) context.getAuthentication().getPrincipal();
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		final UserAccount account;
		try {
			account = registerAccount(email, password);
		} catch(Exception e) {
			return ResponseEntity.badRequest().build();
		}

		if (account != null) {
			return ResponseEntity.ok(account.getUserData());
		} else {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		}
	}

	public UserAccount getUserAccount(String email, String password) {
		return AccessControl.logIn(email, password);
	}

	public UserAccount registerAccount(String email, String password) {
		return AccessControl.register(email, password);
	}
}
