package com.innowell.journalingapp.users;

// import java.util.List;
import com.innowell.journalingapp.config.SecurityConfig;
import com.innowell.journalingapp.users.LoginResponse;
import jakarta.servlet.http.HttpSession;
import journal.model.organisation.UserAccount;
import journal.function.AccessControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/user/")
class UserController {

	@PostMapping("/login")
	ResponseEntity<LoginResponse> logIn(@RequestParam String email, @RequestParam String password) {
		final UserAccount account = AccessControl.logIn(email, password);

		if (account == null) {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		}

		// TODO: generate, save and replicate session token
		// jakarta HttpSession shenanigans

		return ResponseEntity.ok(new LoginResponse(email, account.getRole()));
	}

	@PutMapping("/register")
	@SecurityConfig.IsClinicAdmin
	ResponseEntity<?> register(@RequestParam String email, @RequestParam String password) {
		final UserAccount account;
		try {
			account = AccessControl.register(email, password);
		} catch(Exception e) {
			return ResponseEntity.badRequest().build();
		}

		if (account != null) {
			return ResponseEntity.ok(new LoginResponse(email, account.getRole()));
		} else {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		}
	}
}
