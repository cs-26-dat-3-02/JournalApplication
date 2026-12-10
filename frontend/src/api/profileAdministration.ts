import type { Activity, PersonData, Preferences } from "../types/organisation";

export async function updateProfile(_data: PersonData): Promise<void> {
	throw new Error("Not implemented");
}

export async function changePassword(
	_oldPassword: string,
	_newPassword: string,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function setPreferences(_preferences: Preferences): Promise<void> {
	throw new Error("Not implemented");
}

export async function getMyActivity(): Promise<Activity> {
	throw new Error("Not implemented");
}
