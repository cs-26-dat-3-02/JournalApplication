package journal.api.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import journal.function.ProfileAdministration;
import journal.model.organisation.UserAccount;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.web.context.SecurityContextRepository;

class UserSettingsControllerTest {

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Changing a password delegates to {@link ProfileAdministration} and
	 * responds with 204
	 * No Content when the change succeeds.
	 *
	 * <p>
	 * Sends a {@code ChangePasswordRequest} with current and new passwords for a
	 * mocked
	 * {@code UserData} principal. Expected is 204 No Content and one call to
	 * {@code changePassword}.
	 */
	@Test
	void changePasswordReturnsNoContent() {
		ProfileAdministration profileAdministration = mock(ProfileAdministration.class);
		SecurityContextRepository securityContextRepository = mock(SecurityContextRepository.class);
		UserSettingsController controller = new UserSettingsController(profileAdministration,
				securityContextRepository);
		UserAccount.UserData userData = mock(UserAccount.UserData.class);
		var request = new UserSettingsController.UpdatePasswordRequest("OldPass1!", "NewPass1!");

		ResponseEntity<Void> response = controller.updatePassword(request, userData);

		assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
		verify(profileAdministration).updatePassword(userData, "OldPass1!", "NewPass1!");
	}

	/**
	 * Purpose: Invalid password errors from {@link ProfileAdministration}
	 * result in 400 Bad Request.
	 *
	 * <p>
	 * Configures {@code updatePassword} to throw an
	 * {@code IllegalArgumentException}. Expected is 400 Bad Request.
	 */
	@Test
	void changePasswordReturnsBadRequestForInvalidPassword() {
		ProfileAdministration profileAdministration = mock(ProfileAdministration.class);
		SecurityContextRepository securityContextRepository = mock(SecurityContextRepository.class);
		UserSettingsController controller = new UserSettingsController(profileAdministration,
				securityContextRepository);
		UserAccount.UserData userData = mock(UserAccount.UserData.class);
		var request = new UserSettingsController.UpdatePasswordRequest("Wrong1!", "NewPass1!");
		doThrow(new IllegalArgumentException("Password is incorrect"))
				.when(profileAdministration)
				.updatePassword(userData, "Wrong1!", "NewPass1!");
		ResponseEntity<Void> response = controller.updatePassword(request, userData);
		assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
		verify(profileAdministration).updatePassword(userData, "Wrong1!", "NewPass1!");
	}
}
