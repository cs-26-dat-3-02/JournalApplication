import type { Activity, PersonData, Preferences } from "../types/organisation";

/**
 * Saves the user's own name and contact info.
 *
 * @param _data - The new data.
 * @throws Error always, because it is not implemented yet.
 */
export async function updateProfile(_data: PersonData): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Changes the user's password.
 *
 * @param _oldPassword - The current password.
 * @param _newPassword - The new password.
 * @throws Error always, because it is not implemented yet.
 */
export async function changePassword(
	_oldPassword: string,
	_newPassword: string,
): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Saves the user's settings: language, text size and when the screen locks.
 *
 * @param _preferences - The new settings.
 * @throws Error always, because it is not implemented yet.
 */
export async function setPreferences(_preferences: Preferences): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Gets the user's drafts, recent notes and corrections.
 *
 * @returns The user's activity.
 * @throws Error always, because it is not implemented yet.
 */
export async function getMyActivity(): Promise<Activity> {
	throw new Error("Not implemented");
}
