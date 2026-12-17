package journal.api.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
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
	 * Purpose: Changing a password delegates to {@link ProfileAdministration} and responds with 204
	 * No Content when the change succeeds.
	 *
	 * <p>Sends a {@code ChangePasswordRequest} with current and new passwords for a mocked
	 * {@code UserData} principal. Expected is 204 No Content and one call to
	 * {@code changePassword}.
	 */
	@Test
	void changePasswordReturnsNoContent() {
		ProfileAdministration profileAdministration = mock(ProfileAdministration.class);
		SecurityContextRepository securityContextRepository = mock(SecurityContextRepository.class);
		UserSettingsController controller = new UserSettingsController(profileAdministration, securityContextRepository);
		UserAccount.UserData userData = mock(UserAccount.UserData.class);
		var request = new UserSettingsController.ChangePasswordRequest("OldPass1!", "NewPass1!");

		ResponseEntity<Void> response = controller.changePassword(request, userData);

		assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
		verify(profileAdministration).updatePassword(userData, "OldPass1!", "NewPass1!");
	}

	/**
	 * Purpose: Validation errors from {@link ProfileAdministration} propagate out of the controller
	 * so the global exception handler can map them to 400 Bad Request.
	 *
	 * <p>Configures {@code profileAdministration.changePassword} to throw
	 * {@code IllegalArgumentException}. Calling the controller must rethrow the same exception.
	 */
	@Test
	void changePasswordPropagatesInvalidPasswordError() {
		ProfileAdministration profileAdministration = mock(ProfileAdministration.class);
		SecurityContextRepository securityContextRepository = mock(SecurityContextRepository.class);
		UserSettingsController controller = new UserSettingsController(profileAdministration, securityContextRepository);
		UserAccount.UserData userData = mock(UserAccount.UserData.class);
		var request = new UserSettingsController.ChangePasswordRequest("Wrong1!", "NewPass1!");
		doThrow(new IllegalArgumentException("Current password is incorrect"))
				.when(profileAdministration)
				.updatePassword(userData, "Wrong1!", "NewPass1!");

		assertThatThrownBy(() -> controller.changePassword(request, userData))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
