package journal.function;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.Objects;
import journal.model.organisation.Clinic;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.RegisterRequest;
import journal.model.organisation.UserAccount;
import journal.repository.FootCarePractitionerRepository;
import journal.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccessControl {

	private final UserRepository userRepository;
	private final FootCarePractitionerRepository practitioners;
	public static final String SCREEN_LOCKED_ATTR = "SCREEN_LOCKED";

	public AccessControl(UserRepository userRepository, FootCarePractitionerRepository practitioners) {
		this.userRepository = userRepository;
		this.practitioners = practitioners;
	}

	@Transactional(readOnly = true)
	public UserAccount logIn(LoginRequest loginRequest) {
		UserAccount.validateEmail(loginRequest.email());
		UserAccount user = findUser(loginRequest.email(), "Login failed");
		if (user.verifyPassword(loginRequest.password())) {
			return user;
		}
		throw new IllegalArgumentException("Login failed");
	}

	@Transactional
	public UserAccount register(RegisterRequest registerRequest, UserAccount.UserData userData) {
		UserAccount.validateRegistration(
				registerRequest.email(),
				registerRequest.password(),
				registerRequest.firstName(),
				registerRequest.lastName(),
				registerRequest.address(),
				registerRequest.phone(),
				registerRequest.dateOfBirth(),
				registerRequest.lockAfterMinutes());
		UserAccount user = findUser(userData.getEmail(), "User not found");
		UserAccount newUser = new UserAccount(
				user.getClinicId(),
				registerRequest.role(),
				UserAccount.State.ACTIVE,
				registerRequest.email(),
				UserAccount.hashPassword(registerRequest.password()),
				registerRequest.firstName(),
				registerRequest.lastName(),
				registerRequest.address(),
				registerRequest.phone(),
				registerRequest.dateOfBirth(),
				registerRequest.lockAfterMinutes(),
				UserAccount.EmploymentState.EMPLOYED);
		UserAccount savedUser = userRepository.save(newUser);
		return savedUser;
	}

	// We have role annotations, therefore it is only important to check for the
	// user's clinic id and the patient's clinic id
	@Transactional(readOnly = true)
	public void checkAccess(Clinic patientClinic) {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth == null || !(auth.getPrincipal() instanceof UserAccount.UserData userData)) {
			throw new AccessDeniedException("Not logged in as a clinic user");
		}
		checkAccess(userData, patientClinic);
	}

	@Transactional(readOnly = true)
	public void checkAccess(UserAccount.UserData userData, Clinic patientClinic) {
		UserAccount user = findUser(userData.getEmail(), "User not found");
		if (!Objects.equals(user.getClinicId(), patientClinic.getId())) {
			throw new AccessDeniedException("Patient does not belong to user's clinic");
		}
	}

	public void lockScreen(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.setAttribute(SCREEN_LOCKED_ATTR, Boolean.TRUE);
		}
	}

	@Transactional(readOnly = true)
	public void unlock(HttpServletRequest request, String password, UserAccount.UserData userData) {
		UserAccount user = findUser(userData.getEmail(), "User not found");
		if (!user.verifyPassword(password)) {
			throw new IllegalArgumentException("Password is incorrect");
		}
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.setAttribute(SCREEN_LOCKED_ATTR, Boolean.FALSE);
		}
	}

	public UserAccount acceptInvitation(String token, String password) {
		// TODO: #21 (accesscontrol)
		// What is this for?
		throw new UnsupportedOperationException("Not implemented");
	}

	public FootCarePractitioner currentPractitioner(UserAccount.UserData userData) {
		UserAccount user = findUser(userData.getEmail(), "User not found");
		return practitioners.findById(user.getId()).orElseThrow(NotLoggedInException::new);
	}

	public UserAccount findUser(String email, String errMsg) {
		return userRepository.findByEmail(email).orElseThrow(() -> new IllegalArgumentException(errMsg));
	}
}
