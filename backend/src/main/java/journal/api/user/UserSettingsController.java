package journal.api.user;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import journal.model.organisation.UserAccount;
import journal.function.AccessControl;
import journal.function.ProfileAdministration;

@RestController
@RequestMapping("/api/user/settings")
public class UserSettingsController {
    private final AccessControl accessControl;
    private final ProfileAdministration profileAdministration;
    
    public record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank String newPassword) {}

	public UserSettingsController(AccessControl accessControl, ProfileAdministration profileAdministration) {
		this.accessControl = accessControl;
        this.profileAdministration = profileAdministration;
	}

	@PostMapping("/password")
	public ResponseEntity<Void> changePassword(
			@Valid @RequestBody ChangePasswordRequest request,
			@AuthenticationPrincipal UserAccount.UserData userData) {
		profileAdministration.changePassword(userData, request.currentPassword(), request.newPassword());
		return ResponseEntity.ok().build();
	}
}