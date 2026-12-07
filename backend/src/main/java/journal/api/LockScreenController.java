package journal.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import journal.function.AccessControl;
import journal.model.organisation.UserAccount;

@RestController
@RequestMapping("/api/user/access")
public class LockScreenController {

    private final AccessControl accessControl;

    public LockScreenController(AccessControl accessControl) {
        this.accessControl = accessControl;
    }

    public record UnlockRequest(@NotBlank String password) {
    }

    @PostMapping("/lock")
    public ResponseEntity<Void> lock(HttpServletRequest request) {
        accessControl.lockScreen(request);
        return ResponseEntity.noContent().build();
    }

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