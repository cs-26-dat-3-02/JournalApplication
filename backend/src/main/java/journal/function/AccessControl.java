package journal.function;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.Objects;
import util.Sanitize;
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

	/**
	 * Authenticates a user using their email and password.
	 *
	 * @param loginRequest the user's login credentials
	 * @return the authenticated UserAccount
	 * @throws IllegalArgumentException if the email or password is invalid
	 */
	@Transactional(readOnly = true)
	public UserAccount logIn(LoginRequest loginRequest) {
		String email = Sanitize.trim(loginRequest.email());
		if (!Sanitize.sanitizeEmail(email)) {
			throw new IllegalArgumentException("Login failed");
		}
		UserAccount user = findUser(loginRequest.email(), "Login failed");
		if (user.verifyPassword(loginRequest.password())) {
			return user;
		}
		throw new IllegalArgumentException("Login failed");
	}

	/**
	 * Registers a new user within the authenticated user's clinic.
	 *
	 * @param registerRequest the registration details of the new user
	 * @param userData        the authenticated user's information
	 * @return the newly registered UserAccount
	 * @throws IllegalArgumentException if the registration data is invalid
	 *                                  or the email is already registered
	 */
	@Transactional
	public UserAccount register(RegisterRequest registerRequest, UserAccount.UserData userData) {
		registerRequest = Sanitize.trimRegisterRequest(registerRequest);
		if (!Sanitize.sanitizeRegistration(registerRequest)) {
			throw new IllegalArgumentException("Invalid registration data");
		}
		UserAccount user = findUser(userData.getEmail(), "User not found");
		if (userRepository.existsByEmailIgnoreCase(registerRequest.email())) {
			throw new IllegalArgumentException("Email is already registered");
		}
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
		return userRepository.save(newUser);
	}

    // Role annotations handle role checks; this verifies that the signed-in user belongs to the clinic.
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

	/**
	 * Locks the current user's session screen.
	 *
	 * @param request the HTTP request containing the user's session
	 */
	public void lockScreen(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.setAttribute(SCREEN_LOCKED_ATTR, Boolean.TRUE);
		}
	}

	/**
	 * Unlocks the user's session screen after verifying their password.
	 *
	 * @param request  the HTTP request containing the user's session
	 * @param password the user's password for verification
	 * @param userData the authenticated user's information
	 * @throws IllegalArgumentException if the password is incorrect
	 */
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

	/**
	 * Retrieves the foot care practitioner associated with the authenticated user.
	 *
	 * @param userData the authenticated user's information
	 * @return the authenticated user's FootCarePractitioner
	 * @throws NotLoggedInException if no associated practitioner is found
	 */
	@Transactional(readOnly = true)
	public FootCarePractitioner currentPractitioner(UserAccount.UserData userData) {
		UserAccount user = findUser(userData.getEmail(), "User not found");
		return practitioners.findById(user.getId()).orElseThrow(NotLoggedInException::new);
	}

	/**
	 * Finds a user by their email address.
	 *
	 * @param email  the email address of the user to find
	 * @param errMsg the error message to display if the user is not found
	 * @return the UserAccount associated with the email
	 * @throws IllegalArgumentException if the user cannot be found
	 */
	@Transactional(readOnly = true)
	public UserAccount findUser(String email, String errMsg) {
		return userRepository.findByEmailIgnoreCase(email).orElseThrow(() -> new IllegalArgumentException(errMsg));
	}
}
