package journal.api.user;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import journal.function.ProfileAdministration;
import journal.model.organisation.PersonData;
import journal.model.organisation.Preferences;
import journal.model.organisation.UserAccount;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Handles requests for retrieving and changes to the authenticated user's
 * account information, password and preferences.
 */
@RestController
@PreAuthorize("isAuthenticated()")
@RequestMapping("/api/user/settings")
public class UserSettingsController {
	private final ProfileAdministration profileAdministration;
	private final SecurityContextRepository contextRepository;

	/** The current password, to prove who is asking, and the new one. */
	public record UpdatePasswordRequest(
			@NotBlank String currentPassword, @NotBlank String newPassword) {}

	public UserSettingsController(
			ProfileAdministration profileAdministration, SecurityContextRepository contextRepository) {
		this.profileAdministration = profileAdministration;
		this.contextRepository = contextRepository;
	}

	/**
	 * Retrieves the personal information of the authenticated user.
	 *
	 * @param userData the authenticated user's information
	 * @return ResponseEntity containing the user's personal information,
	 *         or an error status if the request fails
	 */
	@GetMapping("/profile")
	public ResponseEntity<PersonData> getProfile(@AuthenticationPrincipal UserAccount.UserData userData) {
		if (userData == null)
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		PersonData personData;
		try {
			personData = profileAdministration.getProfile(userData);
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().build();
		}
		return ResponseEntity.ok(personData);
	}

	/**
	 * Changes the password of the currently authenticated user.
	 *
	 * <p>
	 * The user must provide their current password as verification before a new
	 * password can be assigned. The current password is validated against the
	 * stored password hash, and the new password must satisfy the system's
	 * password requirements.
	 *
	 * @param updatePasswordRequest contains the user's current password and the
	 *                              desired new password
	 * @param userData              information about the authenticated user
	 *                              requesting the password change
	 * @return 204 No Content, or 400 Bad Request if the current password is
	 *         incorrect or the new one does not meet the requirements
	 */
	@PostMapping("/password")
	public ResponseEntity<Void> updatePassword(
			@Valid @RequestBody UpdatePasswordRequest updatePasswordRequest,
			@AuthenticationPrincipal UserAccount.UserData userData) {
		if (userData == null)
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		try {
			profileAdministration.updatePassword(
					userData, updatePasswordRequest.currentPassword(), updatePasswordRequest.newPassword());
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().build();
		}
		return ResponseEntity.noContent().build();
	}

	/**
	 * Updates the personal information of the authenticated user.
	 *
	 * <p>
	 * The user is retrieved using their authenticated session.
	 * The supplied information is validated before updating
	 * the corresponding fields.
	 *
	 * The date of birth may only be assigned when the user
	 * does not already have a registered date of birth.
	 *
	 * The session is updated too, since it holds a copy of the name and email
	 * and the email is used to find the user on later requests.
	 *
	 * @param userData   the authenticated user's session information
	 * @param personData the new personal information
	 * @return 204 No Content, or 400 Bad Request if the information is invalid or
	 *         the email address is already registered
	 */
	@PostMapping("/profile")
	public ResponseEntity<Void> updateProfile(
			@AuthenticationPrincipal UserAccount.UserData userData,
			@Valid @RequestBody PersonData personData,
			HttpServletRequest request,
			HttpServletResponse response) {
		if (userData == null)
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		UserAccount updatedUser;
		try {
			updatedUser = profileAdministration.updateProfile(userData, personData);
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().build();
		}
		Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(
				updatedUser.getUserData(),
				null,
				List.of(new SimpleGrantedAuthority(
						"ROLE_" + updatedUser.getRole().name())));
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(authentication);
		SecurityContextHolder.setContext(context);
		contextRepository.saveContext(context, request, response);
		return ResponseEntity.noContent().build();
	}

	/**
	 * Retrieves the authenticated user's preferences, so the app can apply them after login.
	 *
	 * @param userData the authenticated user's session information
	 * @return the user's language, text size and lock time
	 */
	@GetMapping("/preferences")
	public Preferences getPreferences(@AuthenticationPrincipal UserAccount.UserData userData) {
		return profileAdministration.getPreferences(userData);
	}

	/**
	 * Updates the authenticated user's preferences.
	 *
	 * @param preferences the user's new language, text size and lock timeout
	 * @param userData    the authenticated user's session information
	 * @return 204 No Content if the preferences were successfully updated
	 */
	@PostMapping("/preferences")
	public ResponseEntity<Void> updatePreferences(
			@Valid @RequestBody Preferences preferences, @AuthenticationPrincipal UserAccount.UserData userData) {

		profileAdministration.updatePreferences(userData, preferences);

		return ResponseEntity.noContent().build();
	}
}
