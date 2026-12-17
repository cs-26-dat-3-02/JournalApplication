import type { JournalField } from "../types/common";
import type { Person } from "../types/organisation";

type Name = Pick<Person, "firstName" | "lastName">;

/**
 * @param n - A month, day, hour or minute.
 * @returns `n` as two digits, e.g. `"07"`.
 */
function pad(n: number): string {
	return String(n).padStart(2, "0");
}

/**
 * Formats a date the Danish way. It cuts the string instead of using `Date`,
 * so no time zone can move the day.
 *
 * @param iso - A date or date-time from the backend, e.g. `"2026-08-02"` or
 * `"2026-08-02T11:20:00"`.
 * @returns The date as `"02.08.2026"`.
 */
export function formatDate(iso: string): string {
	const [y, m, d] = iso.slice(0, 10).split("-");
	return `${d}.${m}.${y}`;
}

/**
 * Formats a date-time the Danish way.
 *
 * @param iso - A date-time from the backend, e.g. `"2026-08-02T11:20:00"`.
 * @returns The date and time as `"02.08.2026 11:20"`.
 */
export function formatDateTime(iso: string): string {
	const t = new Date(iso);
	return `${formatDate(iso)} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

/**
 * Formats when a draft was last saved: the time alone if it was today, so a
 * draft continued from another day does not look as if it was just saved.
 *
 * @param iso - A date-time from the backend, e.g. `"2026-08-02T11:20:00"`.
 * @param now - The current time. Defaults to now; pass a date in tests.
 * @returns `"11:20"` today, otherwise `"02.08.2026 11:20"`.
 */
export function formatSavedAt(iso: string, now = new Date()): string {
	const t = new Date(iso);
	const time = `${pad(t.getHours())}:${pad(t.getMinutes())}`;
	if (t.toDateString() === now.toDateString()) return time;
	return `${pad(t.getDate())}.${pad(t.getMonth() + 1)}.${t.getFullYear()} ${time}`;
}

/**
 * Calculates a person's age.
 *
 * @param dateOfBirth - The birth date, `YYYY-MM-DD`.
 * @param today - The day to count to. Defaults to now; pass a date in tests.
 * @returns The age in whole years on `today`. On the birthday itself the new
 * age counts.
 */
export function age(dateOfBirth: string, today = new Date()): number {
	const born = new Date(dateOfBirth);
	const years = today.getFullYear() - born.getFullYear();
	const hadBirthday =
		today.getMonth() > born.getMonth() ||
		(today.getMonth() === born.getMonth() && today.getDate() >= born.getDate());
	return hadBirthday ? years : years - 1;
}

/**
 * @param person - A patient, practitioner or author.
 * @returns First and last name, without a trailing space when there is no last
 * name.
 */
export function fullName(person: Name): string {
	return `${person.firstName} ${person.lastName}`.trim();
}

/**
 * @param person - A patient, practitioner or author.
 * @returns The initials shown in an avatar, e.g. `TP`.
 */
export function initials(person: Name): string {
	return `${person.firstName.charAt(0)}${person.lastName.charAt(0)}`.toUpperCase();
}

/** The journal fields in the order a note shows them. */
export const journalFields: JournalField[] = [
	"subjective",
	"objective",
	"treatmentPlan",
];
