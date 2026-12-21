import type { Language } from "../types/common";
import type {
	Activity,
	PersonData,
	Preferences,
	TextSize,
} from "../types/organisation";
import { get, post } from "./http";

/**
 * Retrieves the authenticated user's personal information.
 *
 * @returns the user's current personal information
 * @throws ApiError if the request fails
 */
export async function getProfile(): Promise<PersonData> {
	return get<PersonData>("/user/settings/profile");
}

/**
 * Saves the user's own name and contact info.
 *
 * @param data - The new personal information.
 * @throws ApiError if the update fails.
 */
export async function updateProfile(data: PersonData): Promise<void> {
	await post<void>("/user/settings/profile", data);
}

/**
 * Changes the user's password.
 *
 * @param oldPassword - The current password.
 * @param newPassword - The new password.
 * @throws ApiError if the password change fails.
 */
export async function changePassword(
	oldPassword: string,
	newPassword: string,
): Promise<void> {
	await post<void>("/user/settings/password", {
		currentPassword: oldPassword,
		newPassword: newPassword,
	});
}

/** The settings as the backend writes them, e.g. `DA` and `EXTRA_LARGE`. */
type BackendPreferences = {
	language: string;
	textSize: string;
	lockAfterMinutes: number;
};

const textSizes: readonly TextSize[] = ["normal", "large", "extraLarge"];

/** Writes a text size the way the backend does, e.g. `extraLarge` as `EXTRA_LARGE`. */
function toBackendSize(size: TextSize): string {
	return size.replace(/([A-Z])/g, "_$1").toUpperCase();
}

/**
 * Gets the user's settings: language, text size and when the screen locks.
 *
 * @returns The saved settings.
 * @throws ApiError if the request fails.
 */
export async function getPreferences(): Promise<Preferences> {
	const saved = await get<BackendPreferences>("/user/settings/preferences");
	return {
		language: saved.language.toLowerCase() as Language,
		textSize:
			textSizes.find((size) => toBackendSize(size) === saved.textSize) ??
			"normal",
		lockAfterMinutes: saved.lockAfterMinutes,
	};
}

/**
 * Saves the user's settings: language, text size and when the screen locks.
 *
 * @param preferences - The new settings.
 * @throws ApiError if the update fails.
 */
export async function setPreferences(preferences: Preferences): Promise<void> {
	const backendPreferences = {
		language: preferences.language.toUpperCase(),
		textSize: toBackendSize(preferences.textSize),
		lockAfterMinutes: preferences.lockAfterMinutes,
	};
	await post<void>("/user/settings/preferences", backendPreferences);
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
