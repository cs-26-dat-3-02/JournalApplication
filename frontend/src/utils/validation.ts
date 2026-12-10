import { t } from "../i18n";

type Hint = string;

/**
 * Checks that a name only has letters, hyphens, apostrophes and spaces.
 *
 * @param name - The name.
 * @returns A hint to show, or `null` if the name is fine or empty.
 */
export function validateName(name: string): Hint | null {
	if (name === "") return null;
	const regex = /^[\p{L}\p{M}\p{Pd}'\s]+$/u;
	return regex.test(name.trim()) ? null : t("sanitize.nameHint");
}

/**
 * Checks that a phone number is 7 to 15 digits, maybe with a `+` first.
 *
 * @param phone - The phone number.
 * @returns A hint to show, or `null` if the number is fine or empty.
 */
export function validatePhone(phone: string): Hint | null {
	if (phone === "") return null;
	const regex = /^\+?[1-9]\d{6,14}$/;
	return regex.test(phone.trim()) ? null : t("sanitize.phoneHint");
}

/**
 * Checks that an address only has letters, digits, spaces and normal
 * punctuation.
 *
 * @param address - The address.
 * @returns A hint to show, or `null` if the address is fine or empty.
 */
export function validateAddress(address: string): Hint | null {
	if (address === "") return null;
	const regex = /^[\p{L}\p{M}\d][\p{L}\p{M}\d\s.,'\-#/()&]*$/u;
	return regex.test(address.trim()) ? null : t("sanitize.addressHint");
}

/**
 * Checks that a longer text only has letters, digits, punctuation, spaces and
 * line breaks.
 *
 * @param text - The text.
 * @returns A hint to show, or `null` if the text is fine or empty.
 */
export function validateBigtext(text: string): Hint | null {
	if (text === "") return null;
	const regex = /^[\p{L}\p{M}\p{N}\p{P}\p{Z}\r\n]*$/u;
	return regex.test(text.trim()) ? null : t("sanitize.bigtextHint");
}

/**
 * Checks that an email looks like `name@domain.dk`.
 *
 * @param email - The email.
 * @returns A hint to show, or `null` if the email is fine or empty.
 */
export function validateEmail(email: string): Hint | null {
	if (email === "") return null;
	const regex = /^[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}$/u;
	return regex.test(email.trim().toLowerCase())
		? null
		: t("sanitize.emailHint");
}

/**
 * Checks that a date is written like `DD-MM-YYYY`; `/` and `.` also work.
 *
 * @param date - The date.
 * @returns A hint to show, or `null` if the date is fine or empty.
 */
export function validateDate(date: string): Hint | null {
	if (date === "") return null;
	const regex = /^\d{2}[-/.]\d{2}[-/.]\d{4}$/;
	return regex.test(date.trim()) ? null : t("sanitize.dateHint");
}
