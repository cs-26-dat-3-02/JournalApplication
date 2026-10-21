import type { Activity, PersonData, Preferences } from "../types/organisation";

export async function updateProfile(data: PersonData): Promise<void> {
	throw new Error("Not implemented");
}

export async function changePassword(
	oldPassword: string,
	newPassword: string,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function setPreferences(preferences: Preferences): Promise<void> {
	throw new Error("Not implemented");
}

export async function getMyActivity(): Promise<Activity> {
	throw new Error("Not implemented");
}
