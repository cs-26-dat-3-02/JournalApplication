package journal.function;

import journal.model.organisation.Activity;
import journal.model.organisation.PersonData;
import journal.model.organisation.Preferences;
import journal.model.organisation.UserAccount;
import journal.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import util.Sanitize;

/**
 * The logged-in user's own profile, password and preferences.
 *
 * <p>The user is always found from the session and never from an id in the request, so nobody can change
 * another user's profile.
 */
@Service
public class ProfileAdministration {

	private final AccessControl accessControl;
	private final UserRepository userRepository;

	public ProfileAdministration(AccessControl accessControl, UserRepository userRepository) {
		this.accessControl = accessControl;
		this.userRepository = userRepository;
	}

	/**
	 * Retrieves the personal information of the authenticated user.
	 *
	 * @param userData the authenticated user's information
	 * @return PersonData containing the user's personal information
	 */
	@Transactional(readOnly = true)
	public PersonData getProfile(UserAccount.UserData userData) {
		UserAccount user = accessControl.findUser(userData.getEmail(), "User not found");
		return new PersonData(
				user.getFirstName(),
				user.getLastName(),
				user.getPhone(),
				user.getEmail(),
				user.getAddress(),
				user.getDateOfBirth());
	}

	/**
	 * Updates the personal information of the authenticated user. The date of birth is
	 * only set if the user does not have one yet.
	 *
	 * @param userData   the authenticated user's information
	 * @param personData the new personal information to update
	 * @return the updated UserAccount
	 * @throws IllegalArgumentException if the personal information is invalid
	 *                                  or the email is already registered
	 */
	@Transactional
	public UserAccount updateProfile(UserAccount.UserData userData, PersonData personData) {
		UserAccount user = accessControl.findUser(userData.getEmail(), "User not found");
		personData = Sanitize.trimPersonData(personData);
		if (!Sanitize.sanitizePersonData(personData) || !Sanitize.sanitizeDateOfBirth(personData.dateOfBirth())) {
			throw new IllegalArgumentException("Invalid personal information");
		}
		user.setFirstName(personData.firstName());
		user.setLastName(personData.lastName());
		user.setPhone(personData.phone());
		if (!user.getEmail().equalsIgnoreCase(personData.email())) {
			if (userRepository.existsByEmailIgnoreCase(personData.email())) {
				throw new IllegalArgumentException("Email is already registered");
			}
			user.setEmail(personData.email());
		}
		user.setAddress(personData.address());
		if (user.getDateOfBirth() == null) {
			user.setDateOfBirth(personData.dateOfBirth());
		}
		return userRepository.saveAndFlush(user);
	}

	/**
	 * Updates the password of the authenticated user.
	 *
	 * @param userData        the authenticated user's information
	 * @param currentPassword the user's current password
	 * @param newPassword     the new password to set
	 * @throws IllegalArgumentException if the current password is incorrect
	 *                                  or the new password is invalid
	 */
	@Transactional
	public void updatePassword(UserAccount.UserData userData, String currentPassword, String newPassword) {
		UserAccount user = accessControl.findUser(userData.getEmail(), "User not found");
		if (!user.verifyPassword(currentPassword)) {
			throw new IllegalArgumentException("Password is incorrect");
		}
		if (!Sanitize.sanitizePassword(newPassword)) {
			throw new IllegalArgumentException("New password does not meet the requirements");
		}
		user.setPassword(newPassword);
	}

	/**
	 * Retrieves the preferences of the authenticated user.
	 *
	 * @param userData the authenticated user's information
	 * @return the user's language, text size and lock time
	 */
	@Transactional(readOnly = true)
	public Preferences getPreferences(UserAccount.UserData userData) {
		return accessControl.findUser(userData.getEmail(), "User not found").getPreferences();
	}

	/**
	 * Updates the preferences of the authenticated user.
	 *
	 * @param userData    the authenticated user's information
	 * @param preferences the new preferences to apply
	 */
	@Transactional
	public void updatePreferences(UserAccount.UserData userData, Preferences preferences) {
		UserAccount user = accessControl.findUser(userData.getEmail(), "User not found");
		user.setPreferences(preferences);
	}

	public Activity getMyActivity(UserAccount user) {
		// TODO: #30 (profilindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
