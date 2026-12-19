package util;

import java.time.LocalDate;
import java.util.regex.Pattern;
import journal.model.organisation.PatientData;
import journal.model.organisation.PersonData;
import journal.model.organisation.RegisterRequest;

/**
 * Validates patient and person input strings against allowed character
 * patterns.
 */
public class Sanitize {
	private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?(?=(?:\\D*\\d){7,15}\\D*$)[0-9\\s-]+$");
	private static final Pattern USERNAME_PATTERN = Pattern.compile("^(?=.*\\p{L})[\\p{L}\\p{M}\\p{Pd}'\\s]+$");
	private static final Pattern BIGTEXT_PATTERN = Pattern.compile("^[\\p{L}\\p{M}\\p{N}\\p{P}\\p{Z}\\r\\n]*$");
	private static final Pattern ADDRESS_PATTERN = Pattern
			.compile("^[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d\\s.,'\\-#/()&]*$");
	private static final Pattern MAIL_PATTERN = Pattern
			.compile("^[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}$");
	private static final Pattern PASSWORD_PATTERN = Pattern.compile(
			"^(?=.*[0-9])(?=.*[A-ZÆØÅ])(?=.*[^a-zA-Z0-9æøåÆØÅ]).{8,}$");

	/**
	 * Returns {@code true} if {@code name} matches the allowed
	 * name pattern.
	 */
	public static boolean sanitizeName(String name) {
		if (name == null || name.isEmpty()) return true;
		return USERNAME_PATTERN.matcher(name).matches();
	}

	/**
	 * Returns {@code true} if {@code phone} is {@code null} or matches the phone
	 * pattern.
	 */
	public static boolean sanitizePhone(String phone) {
		if (phone == null || phone.isEmpty())
			return true;
		return PHONE_PATTERN.matcher(phone.replace(" ", "")).matches();
	}

	/**
	 * Returns {@code true} if {@code address} is {@code null} or matches the
	 * allowed address pattern.
	 */
	public static boolean sanitizeAddress(String address) {
		if (address == null || address.isEmpty())
			return true;
		return ADDRESS_PATTERN.matcher(address).matches();
	}

	/**
	 * Returns {@code true} if {@code text} is {@code null} or matches the free-text
	 * pattern.
	 */
	public static boolean sanitizeBigtext(String text) {
		if (text == null || text.isEmpty())
			return true;
		return BIGTEXT_PATTERN.matcher(text).matches();
	}

	/**
	 * Returns {@code true} if {@code email} is {@code null} or matches the email
	 * pattern.
	 */
	public static boolean sanitizeEmail(String email) {
		if (email == null || email.isEmpty())
			return true;
		return MAIL_PATTERN.matcher(email).matches();
	}

	/**
	 * Returns {@code true} if {@code password} is {@code null} or matches the
	 * password pattern.
	 */
	public static boolean sanitizePassword(String password) {
		if (password == null || password.isEmpty())
			return true;
		return PASSWORD_PATTERN.matcher(password).matches();
	}

	/**
	 * Returns {@code true} if {@code minutes} is {@code null} or if it's greater
	 * than or equal to 1 but less than or equal to 120.
	 */
	public static boolean sanitizeLockAfterMinutes(Integer minutes) {
		if (minutes == null)
			return true;
		return minutes >= 1 && minutes <= 120;
	}

	/**
	 * Returns {@code true} if {@code minutes} is {@code null} or if it's greater
	 * than or equal to 1 but less than or equal to 120.
	 */
	public static boolean sanitizeDateOfBirth(LocalDate dateOfBirth) {
		if (dateOfBirth == null)
			return true;
		return dateOfBirth.isAfter(LocalDate.now().minusYears(18));
	}

	/**
	 * Purpose to check for volations with the given string against the pattern for
	 * said string.
	 *
	 * @param data string
	 * @return true if null, or 0 violations otherwise false
	 */
	public static boolean sanitizePersonData(PersonData data) {
		if (data == null)
			return false;
		return sanitizeName(data.firstName())
				&& sanitizeName(data.lastName())
				&& sanitizePhone(data.phone())
				&& (isBlank(data.email()) || sanitizeEmail(data.email()))
				&& (isBlank(data.address()) || sanitizeAddress(data.address()));
	}

	/**
	 * Validates all fields of {@code data}, allowing a blank optional occupation
	 * field.
	 */
	public static boolean sanitizePatientData(PatientData data) {
		if (data == null)
			return false;
		return sanitizePersonData(data.person())
				&& (isBlank(data.occupation()) || sanitizeName(data.occupation()))
				&& sanitizeBigtext(data.naturalRemedies())
				&& sanitizeBigtext(data.other());
	}

	/**
	 * Validates all fields of {@code request}, allowing a blank optional occupation
	 * field.
	 */
	public static boolean sanitizeRegistration(RegisterRequest request) {
		if (request == null)
			return false;
		return sanitizeName(request.firstName())
				&& sanitizeName(request.lastName())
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
				emptyToNull(data.firstName()),
				emptyToNull(data.lastName()),
				emptyToNull(data.phone()),
				emptyToNull(data.email()),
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

	/*
	 * The edit screen sends an empty string for an optional field the practitioner
	 * leaves empty, so
	 * it counts as not filled in rather than as an invalid value.
	 */
	private static boolean isBlank(String value) {
		return value == null || value.isBlank();
	}
}
