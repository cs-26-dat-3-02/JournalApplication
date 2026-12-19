package util;

import java.time.LocalDate;
import java.util.regex.Pattern;
import journal.model.organisation.PatientData;
import journal.model.organisation.PersonData;
import journal.model.organisation.RegisterRequest;

/**
 * Checks and trims text typed by users before it is stored.
 *
 * <p>Despite the name, the {@code sanitize...} methods do not change the text. They return whether it is
 * allowed, and the caller rejects it if not. Only the {@code trim...} methods and {@link #emptyToNull}
 * return changed text.
 *
 * <p>Each pattern lists what <i>is</i> allowed (an allowlist) rather than what is forbidden, so a
 * character nobody thought of is rejected. A single value that is {@code null} is always allowed, since
 * whether it is required is for the caller to decide.
 *
 * <p>Parts of the patterns used below:
 *
 * <ul>
 *   <li>{@code \p{L}} is a letter in any alphabet, so æ, ø, å, ü and é are included.
 *   <li>{@code \p{M}} is an accent stored as a character of its own, as some keyboards do.
 *   <li>{@code \p{N}}, {@code \p{P}} and {@code \p{Z}} are numbers, punctuation and spaces.
 *   <li>{@code (?=...)} is a lookahead: it requires something to be present without consuming it.
 *   <li>{@code ^} and {@code $} mean that the whole text must match, not just a part of it.
 * </ul>
 *
 * <p>This is not what protects against SQL injection. Hibernate does that by sending values separately
 * from the SQL, so a name like {@code O'Neil} is safe to store.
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
	 * Returns {@code true} if {@code name} is {@code null} or a valid name. Also used for occupation.
	 *
	 * <p>Allowed: letters, spaces, hyphens and apostrophes, with at least one letter. Numbers and full
	 * stops are not.
	 *
	 * <p>Valid: {@code Anne-Marie}, {@code O'Neil}. Invalid: {@code Jens 2}, {@code J.}, an empty text.
	 */
	public static boolean sanitizeName(String name) {
		if (name == null) return true;
		return USERNAME_PATTERN.matcher(name).matches();
	}

	/**
	 * Returns {@code true} if {@code phone} is {@code null}, empty or a valid phone number.
	 *
	 * <p>Allowed: 7 to 15 digits, with spaces and hyphens between them and an optional {@code +} in front.
	 * 15 digits is the longest an international number can be.
	 *
	 * <p>Valid: {@code 20 11 22 33}, {@code +45 20112233}. Invalid: {@code 123456}, {@code (45) 20112233}.
	 */
	public static boolean sanitizePhone(String phone) {
		if (phone == null || phone.isEmpty())
			return true;
		return PHONE_PATTERN.matcher(phone.replace(" ", "")).matches();
	}

	/**
	 * Returns {@code true} if {@code address} is {@code null}, empty or a valid address. Also used for a
	 * clinic's name.
	 *
	 * <p>Allowed: letters, numbers, spaces and the characters {@code . , ' - # / ( ) &}. The first character
	 * must be a letter or a number.
	 *
	 * <p>Valid: {@code Vestergade 12, 2. th.}, {@code Fod & Krop (1/2)}. Invalid: {@code #12}, {@code a;b},
	 * {@code <b>}.
	 */
	public static boolean sanitizeAddress(String address) {
		if (address == null || address.isEmpty())
			return true;
		return ADDRESS_PATTERN.matcher(address).matches();
	}

	/**
	 * Returns {@code true} if {@code text} is {@code null}, empty or valid free text, such as a description.
	 *
	 * <p>Allowed: letters, numbers, punctuation, spaces and line breaks. Symbols are not, which keeps out
	 * HTML tags and emoji, but also {@code +}, {@code =}, {@code €} and {@code °}. Tabs are not allowed
	 * either.
	 *
	 * <p>Valid: {@code Ondt i hælen (50%), "værst om natten"}. Invalid: {@code <b>}, {@code 37°}.
	 */
	public static boolean sanitizeBigtext(String text) {
		if (text == null || text.isEmpty())
			return true;
		return BIGTEXT_PATTERN.matcher(text).matches();
	}

	/**
	 * Returns {@code true} if {@code email} is {@code null}, empty or looks like an email address.
	 *
	 * <p>Required: letters, numbers or {@code . _ % + -}, then an at sign, a domain, a full stop and at
	 * least two letters. It only checks the form, not that the address exists.
	 *
	 * <p>Valid: {@code anna@klinik.dk}, {@code søren@blåbær.dk}. Invalid: {@code anna@klinik}, {@code
	 * anna@klinik.d}.
	 */
	public static boolean sanitizeEmail(String email) {
		if (email == null || email.isEmpty())
			return true;
		return MAIL_PATTERN.matcher(email).matches();
	}

	/**
	 * Returns {@code true} if {@code password} is {@code null}, empty or strong enough.
	 *
	 * <p>Required: at least 8 characters, with at least one number, one capital letter and one character
	 * that is neither a letter nor a number. A lowercase letter is not required.
	 *
	 * <p>Valid: {@code Password1!}. Invalid: {@code Password1}, {@code password1!}, {@code Pass1!}.
	 *
	 * <p>An empty password passes, so the caller must check that there is one.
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
	 * Returns {@code true} if {@code dateOfBirth} is {@code null} or at least 18 years ago. Used for
	 * users, not for patients.
	 */
	public static boolean sanitizeDateOfBirth(LocalDate dateOfBirth) {
		if (dateOfBirth == null)
			return true;
		return !dateOfBirth.isAfter(LocalDate.now().minusYears(18));
	}

	/**
	 * Checks the name, phone, email and address of {@code data}. The date of birth is not checked here,
	 * since the age limit only applies to users, see {@link #sanitizeDateOfBirth}.
	 *
	 * @param data the person's details
	 * @return {@code true} if every field is allowed, {@code false} if one is not or {@code data} is
	 *     {@code null}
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
	 * Checks all fields of {@code request} for a new user except the role, including the age limit and the
	 * strength of the password.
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

	/** Trims the text and turns an empty text into {@code null}, so "not filled in" is stored in one way. */
	public static String emptyToNull(String value) {
		String trimmed = trim(value);
		return trimmed == null || trimmed.isEmpty() ? null : trimmed;
	}

	/**
	 * Removes leading and trailing whitespace from the text fields
	 * of a PersonData record. Empty fields become {@code null}.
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
	 * of a RegisterRequest. An empty address or phone becomes {@code null}. The
	 * password is left as typed, since a space can be part of it.
	 *
	 * @param data the registration to normalize
	 * @return a new RegisterRequest containing normalized strings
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

	/**
	 * The edit screen sends an empty string for an optional field the practitioner
	 * leaves empty, so
	 * it counts as not filled in rather than as an invalid value.
	 */
	private static boolean isBlank(String value) {
		return value == null || value.isBlank();
	}
}
