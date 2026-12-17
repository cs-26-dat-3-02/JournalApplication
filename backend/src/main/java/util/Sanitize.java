package util;

import java.time.LocalDate;
import java.util.regex.Pattern;
import journal.model.organisation.PatientData;
import journal.model.organisation.PersonData;
import journal.model.organisation.RegisterRequest;

public class Sanitize {
	private static final Pattern DATE_PATTERN = Pattern.compile("[./]");
	private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[1-9]\\d{6,14}$");
	private static final Pattern USERNAME_PATTERN = Pattern.compile("[\\p{L}\\p{M}\\p{Pd}'\\s]+$");
	private static final Pattern BIGTEXT_PATTERN = Pattern.compile("^[\\p{L}\\p{M}\\p{N}\\p{P}\\p{Z}\\r\\n]*$");
	private static final Pattern ADDRESS_PATTERN = Pattern
			.compile("^[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d\\s.,'\\-#/()&]*$");
	private static final Pattern MAIL_PATTERN = Pattern
			.compile("^[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}$");
	private static final Pattern PASSWORD_PATTERN = Pattern.compile(
			"^(?=.*[0-9])(?=.*[A-ZÆØÅ])(?=.*[^a-zA-Z0-9æøåÆØÅ]).{8,}$");

	// if it complies with pattern then it return true.

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param name string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizeName(String name) {
		if (name == null)
			return true;

		var matcher = USERNAME_PATTERN.matcher(name);
		return matcher.matches();
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param phone string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizePhone(String phone) {
		if (phone == null)
			return true;

		var matcher = PHONE_PATTERN.matcher(phone);
		return matcher.matches();
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param address string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizeAddress(String address) {
		if (address == null)
			return true;

		var matcher = ADDRESS_PATTERN.matcher(address);
		return matcher.matches();
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param text string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizeBigtext(String text) {
		if (text == null)
			return true;

		var matcher = BIGTEXT_PATTERN.matcher(text);
		return matcher.matches();
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param email string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizeEmail(String email) {
		if (email == null)
			return true;

		var matcher = MAIL_PATTERN.matcher(email);
		return matcher.matches();
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param email string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizePassword(String password) {
		if (password == null)
			return true;

		var matcher = PASSWORD_PATTERN.matcher(password);
		return matcher.matches();
	}

	public static boolean sanitizeLockAfterMinutes(Integer minutes) {
		if (minutes == null)
			return true;

		return minutes >= 1 && minutes <= 120;
	}

	public static boolean sanitizeDateOfBirth(LocalDate dateOfBirth) {
		if (dateOfBirth == null)
			return true;

		return !dateOfBirth.isAfter(LocalDate.now().minusYears(18));
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param data string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizePersonData(PersonData data) {
		return sanitizeName(data.firstName())
				&& sanitizeName(data.lastName())
				&& sanitizePhone(data.phone())
				&& sanitizeEmail(data.email())
				&& sanitizeAddress(data.address())
				&& sanitizeDateOfBirth(data.dateOfBirth());
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param static public boolean sanitizePatientData(PatientData data) {
	 *               string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizePatientData(PatientData data) {
		return sanitizePersonData(data.person())
				&& sanitizeName(data.occupation())
				&& sanitizeBigtext(data.naturalRemedies())
				&& sanitizeBigtext(data.other());
	}

	public static boolean sanitizeRegistration(RegisterRequest request) {
		return sanitizeName(request.firstName())
				&&	sanitizeName(request.lastName())
				&& sanitizePhone(request.phone())
				&& sanitizeEmail(request.email())
				&& sanitizeAddress(request.address())
				&& sanitizeDateOfBirth(request.dateOfBirth())
				&& sanitizePassword(request.password())
				&& sanitizeLockAfterMinutes(request.lockAfterMinutes());
	}

	/**
	 * Removes leading and trailing whitespace from a string.
	 *
	 * @param value the string to trim, or null
	 * @return the trimmed string, or null if the input is null
	 */
	public static String trim(String value) {
		return value == null ? null : value.strip();
	}

	public static String emptyToNull(String value) {
		String trimmed = trim(value);
		return trimmed == null || trimmed.isEmpty() ? null : trimmed;
	}

	/**
	 * Removes leading and trailing whitespace from the text fields
	 * of a PersonData record.
	 *
	 * Null values remain null, and the date of birth is unchanged.
	 *
	 * @param data the personal information to normalize
	 * @return a new PersonData containing normalized strings
	 */
	public static PersonData trimPersonData(PersonData data) {
		return new PersonData(
				trim(data.firstName()),
				trim(data.lastName()),
				emptyToNull(data.phone()),
				trim(data.email()),
				emptyToNull(data.address()),
				data.dateOfBirth());
	}

	/**
	 * Removes leading and trailing whitespace from the text fields
	 * of a PersonData record.
	 *
	 * Null values remain null, and the date of birth is unchanged.
	 *
	 * @param data the personal information to normalize
	 * @return a new PersonData containing normalized strings
	 */
	public static RegisterRequest trimRegisterRequest(RegisterRequest data) {
		return new RegisterRequest(
				data.role(),
				trim(data.email()),
				data.password(),
				trim(data.firstName()),
				trim(data.lastName()),
				emptyToNull(data.address()),
				emptyToNull(data.phone()),
				data.dateOfBirth(),
				data.lockAfterMinutes());
	}
}
