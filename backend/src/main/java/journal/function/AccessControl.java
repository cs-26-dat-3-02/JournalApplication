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
import util.Sanitize;

/**
 * Login, registration, screen lock, and the check that users only reach their own clinic's data.
 *
 * <p>{@link #logIn} only verifies the email and password. {@link journal.api.user.UserController} then
 * checks that the account is active and stores a {@link UserAccount.UserData} in the session. On later
 * requests Spring passes that object to the controllers as {@code @AuthenticationPrincipal}.
 *
 * <p>Roles are checked with annotations in {@link journal.SecurityConfig}. {@link #checkAccess} covers
 * what a role cannot express: which clinic the data belongs to.
 */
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
	 * <p>The error is the same whether the email or the password is wrong, so the message does not
	 * reveal which emails have an account.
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
		UserAccount user = findUser(email, "Login failed");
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
		// System administrators belong to no clinic, so a clinic administrator cannot create one.
		if (registerRequest.role() == UserAccount.Role.SYSTEM_ADMIN) {
			throw new IllegalArgumentException("A clinic user cannot be a system administrator");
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

	/**
	 * Checks that the logged-in user belongs to {@code clinic}. Controllers call this with the clinic
	 * that owns the data they have loaded.
	 *
	 * @throws AccessDeniedException if the user belongs to another clinic; the API answers 403
	 */
	@Transactional(readOnly = true)
	public void checkAccess(Clinic clinic) {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth == null || !(auth.getPrincipal() instanceof UserAccount.UserData userData)) {
			throw new AccessDeniedException("Not logged in as a clinic user");
		}
		checkAccess(userData, clinic);
	}

	/**
	 * The same check as {@link #checkAccess(Clinic)}, for a given user.
	 *
	 * @throws AccessDeniedException if the user belongs to another clinic
	 */
	@Transactional(readOnly = true)
	public void checkAccess(UserAccount.UserData userData, Clinic clinic) {
		UserAccount user = findUser(userData.getEmail(), "User not found");
		if (!Objects.equals(user.getClinicId(), clinic.getId())) {
			throw new AccessDeniedException("User is not permitted to access the clinic");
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
