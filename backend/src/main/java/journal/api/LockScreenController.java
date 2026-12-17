package journal.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import journal.SecurityConfig.IsClinicAdmin;
import journal.function.AccessControl;
import journal.model.organisation.UserAccount;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@IsClinicAdmin 
@RequestMapping("/api/user/access")
public class LockScreenController {

	private final AccessControl accessControl;

	public LockScreenController(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public record UnlockRequest(@NotBlank String password) {
	}

	/**
	 * Locks the current user's session.
	 *
	 * <p>
	 * The session remains authenticated, but access to protected API
	 * endpoints is blocked by the {@code ScreenLockFilter} until the
	 * session is unlocked again.
	 *
	 * @param request the current HTTP request containing the user's session
	 * @return a {@code 204 No Content} response when the session has
	 *         been marked as locked
	 */
	@PostMapping("/lock")
	public ResponseEntity<Void> lock(HttpServletRequest request) {
		accessControl.lockScreen(request);
		return ResponseEntity.noContent().build();
	}

	/**
	 * Unlocks a previously locked session.
	 *
	 * <p>
	 * The provided password is verified against the authenticated user's
	 * account. If verification succeeds, the session lock is removed and the
	 * user regains access to protected endpoints.
	 *
	 * @param unlockRequest contains the password used to unlock the session
	 * @param userData      information about the currently authenticated user
	 * @param request       the current HTTP request containing the user's session
	 * @return a {@code 204 No Content} response if the session was unlocked
	 *         successfully, or {@code 401 Unauthorized} if the password is invalid
	 */
	@PostMapping("/unlock")
	public ResponseEntity<Void> unlock(
			@Valid @RequestBody UnlockRequest unlockRequest,
			@AuthenticationPrincipal UserAccount.UserData userData,
			HttpServletRequest request) {
		try {
			accessControl.unlock(request, unlockRequest.password(), userData);
		} catch (IllegalArgumentException e) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}
		return ResponseEntity.noContent().build();
	}
}
