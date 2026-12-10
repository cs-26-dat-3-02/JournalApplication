package util;

import java.util.regex.Pattern;
import journal.model.organisation.PatientData;
import journal.model.organisation.PersonData;

/** Validates patient and person input strings against allowed character patterns. */
public class Sanitize {
	private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[1-9]\\d{6,14}$");
	private static final Pattern USERNAME_PATTERN = Pattern.compile("[\\p{L}\\p{M}\\p{Pd}'\\s]+$");
	private static final Pattern BIGTEXT_PATTERN = Pattern.compile("^[\\p{L}\\p{M}\\p{N}\\p{P}\\p{Z}\\r\\n]*$");
	private static final Pattern ADDRESS_PATTERN =
			Pattern.compile("^[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d\\s.,'\\-#/()&]*$");
	private static final Pattern MAIL_PATTERN =
			Pattern.compile("^[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}$");

	/** Returns {@code true} if {@code name} is {@code null} or matches the allowed name pattern. */
	public static boolean sanitizeName(String name) {
		if (name == null) return true;
		return USERNAME_PATTERN.matcher(name).matches();
	}

	/**
	 * Returns {@code true} if {@code phone} is {@code null} or matches the phone pattern after
	 * ignoring spaces.
	 */
	public static boolean sanitizePhone(String phone) {
		if (phone == null) return true;

		// Numbers are written in groups, e.g. "+45 12 34 56 78", as the dev seed and the screens show
		// them, so spaces are ignored when the digits are checked.
		return PHONE_PATTERN.matcher(phone.replace(" ", "")).matches();
	}

	/** Returns {@code true} if {@code address} is {@code null} or matches the allowed address pattern. */
	public static boolean sanitizeAddress(String address) {
		if (address == null) return true;
		return ADDRESS_PATTERN.matcher(address).matches();
	}

	/** Returns {@code true} if {@code text} is {@code null} or matches the free-text pattern. */
	public static boolean sanitizeBigtext(String text) {
		if (text == null) return true;
		return BIGTEXT_PATTERN.matcher(text).matches();
	}

	/** Returns {@code true} if {@code email} is {@code null} or matches the email pattern. */
	public static boolean sanitizeEmail(String email) {
		if (email == null) return true;
		return MAIL_PATTERN.matcher(email).matches();
	}

	/** Validates all fields of {@code data}, allowing blank optional email and address fields. */
	public static boolean sanitizePersonData(PersonData data) {
		if (data == null) return false;
		return sanitizeName(data.firstName())
				&& sanitizeName(data.lastName())
				&& sanitizePhone(data.phone())
				&& (isBlank(data.email()) || sanitizeEmail(data.email()))
				&& (isBlank(data.address()) || sanitizeAddress(data.address()));
	}

	/** Validates all fields of {@code data}, allowing a blank optional occupation field. */
	public static boolean sanitizePatientData(PatientData data) {
		if (data == null) return false;
		return sanitizePersonData(data.person())
				&& (isBlank(data.occupation()) || sanitizeName(data.occupation()))
				&& sanitizeBigtext(data.naturalRemedies())
				&& sanitizeBigtext(data.other());
	}

	/*
	 * The edit screen sends an empty string for an optional field the practitioner leaves empty, so
	 * it counts as not filled in rather than as an invalid value.
	 */
	private static boolean isBlank(String value) {
		return value == null || value.isBlank();
	}
}
