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
	return regex.test(phone.replace(/ /g, "")) ? null : t("sanitize.phoneHint");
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

export interface ParsedDate {
	year: number;
	month: number;
	day: number;
}

/**
 * Reads a date written as `DDMMYYYY`, `DD-MM-YYYY`, `DD.MM.YYYY`, `DD/MM/YYYY`,
 * `DD MM YYYY` or `YYYY-MM-DD`, and checks that the day exists.
 *
 * @param input - The date as typed.
 * @returns The day, month and year, or `null` if it is not a real date.
 */
export function parseDateInput(input: string): ParsedDate | null {
	const trimmed = input.trim();
	if (!trimmed) return null;

	let day: number;
	let month: number;
	let year: number;

	const compact = trimmed.match(/^(\d{2})(\d{2})(\d{4})$/);
	const dmy = trimmed.match(/^(\d{1,2})[.\-/\s](\d{1,2})[.\-/\s](\d{4})$/);
	const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);

	if (compact) {
		day = Number(compact[1]);
		month = Number(compact[2]);
		year = Number(compact[3]);
	} else if (dmy) {
		day = Number(dmy[1]);
		month = Number(dmy[2]);
		year = Number(dmy[3]);
	} else if (iso) {
		year = Number(iso[1]);
		month = Number(iso[2]);
		day = Number(iso[3]);
	} else {
		return null;
	}

	if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
		return null;
	}

	const check = new Date(year, month - 1, day);
	if (
		check.getFullYear() !== year ||
		check.getMonth() !== month - 1 ||
		check.getDate() !== day
	) {
		return null;
	}

	return { year, month, day };
}

/**
 * Writes a date as `DD-MM-YYYY`.
 *
 * @param year - The year.
 * @param month - The month, 1 to 12.
 * @param day - The day of the month.
 * @returns The date as text.
 */
export function formatDateInput(
	year: number,
	month: number,
	day: number,
): string {
	return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`;
}

/**
 * Turns any date the field accepts into `YYYY-MM-DD`.
 *
 * @param input - The date as typed.
 * @returns The date as `YYYY-MM-DD`, `""` for an empty field, or the input if it is not a date.
 */
export function toIsoDate(input: string): string {
	const trimmed = input.trim();
	if (!trimmed) return "";
	const parsed = parseDateInput(trimmed);
	if (!parsed) return trimmed;
	return `${parsed.year}-${String(parsed.month).padStart(2, "0")}-${String(parsed.day).padStart(2, "0")}`;
}

/**
 * Checks that a date is written like `DD-MM-YYYY`; `/` and `.` also work.
 *
 * @param date - The date.
 * @returns A hint to show, or `null` if the date is fine or empty.
 */
export function validateDate(date: string): Hint | null {
	if (date.trim() === "") return null;
	const parsed = parseDateInput(date);
	if (!parsed) return t("sanitize.dateHint");

	const today = new Date();
	const candidate = new Date(parsed.year, parsed.month - 1, parsed.day);
	const todayEnd = new Date(
		today.getFullYear(),
		today.getMonth(),
		today.getDate(),
	);
	if (candidate > todayEnd) return t("sanitize.dateHint");

	return null;
}
