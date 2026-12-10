import type { Role, UserData } from "../types/organisation";
import { ApiError, get, post, setOnLocked } from "./http";

type LockScreenHandler = () => void;
let onLockScreen: LockScreenHandler | null = null;

/**
 * Turns the role from the backend (`FCP`, `CLINIC_ADMIN`, ...) into the app's role name.
 *
 * @param role - The role as the backend writes it.
 * @returns The app's role. Unknown roles become `fcp`.
 */
function normalizeRole(role: string): Role {
	switch (role) {
		case "FCP":
		case "fcp":
			return "fcp";
		case "CLINIC_ADMIN":
		case "clinicAdmin":
			return "clinicAdmin";
		case "SYSTEM_ADMIN":
		case "systemAdmin":
			return "systemAdmin";
		default:
			return "fcp";
	}
}

/**
 * Returns the user data with the role turned into the app's role name.
 *
 * @param raw - The user data from the backend.
 * @returns The same data with a normalized role.
 */
function normalizeUserData(raw: UserData & { role: string }): UserData {
	return {
		...raw,
		role: normalizeRole(raw.role),
	};
}

/**
 * Sets the function that `lock` calls to show the lock screen.
 *
 * @param handler - The function, or `null` to remove it.
 */
export function setOnLockScreen(handler: LockScreenHandler | null): void {
	onLockScreen = handler;
	setOnLocked(handler);
}

/**
 * Logs the user in. The backend sets a session cookie.
 *
 * @param email - The user's email.
 * @param password - The user's password.
 * @returns The logged-in user.
 * @throws ApiError if the login fails.
 */
export async function logIn(
	email: string,
	password: string,
): Promise<UserData> {
	const data = await post<UserData & { role: string }>("/user/login", {
		email,
		password,
	});
	return normalizeUserData(data);
}

/**
 * Asks the backend who the session cookie belongs to.
 *
 * @returns The logged-in user, or `null` if there is no valid session.
 * @throws ApiError for other errors than a missing session.
 */
export async function getMe(): Promise<UserData | null> {
	try {
		const data = await get<(UserData & { role: string }) | null>("/user/me");
		return data ? normalizeUserData(data) : null;
	} catch (e) {
		if (e instanceof ApiError && (e.status === 401 || e.status === 403))
			return null;
		throw e;
	}
}

/** Logs the user out. */
export async function logOut(): Promise<void> {
	await post<void>("/user/logout", {});
}

/**
 * Locks the session, so the backend refuses every call until the password is
 * entered again.
 *
 * @param showLockScreen - Whether to show the app's lock screen. A screen with
 * its own way of unlocking, like the consent handback, passes `false`.
 */
export async function lock(showLockScreen = true): Promise<void> {
	await post<void>("/user/access/lock", {});
	if (showLockScreen) onLockScreen?.();
}

/**
 * Unlocks the session with the user's password.
 *
 * @param password - The user's password.
 * @throws ApiError if the password is wrong or the call fails.
 */
export async function unlock(password: string): Promise<void> {
	await post<void>("/user/access/unlock", { password });
}

/**
 * Sets the password for an invited user and logs them in.
 *
 * @param _token - The token from the invitation.
 * @param _password - The new password.
 * @returns The new user.
 * @throws Error always, because it is not implemented yet.
 */
export async function acceptInvitation(
	_token: string,
	_password: string,
): Promise<UserData> {
	throw new Error("Not implemented");
}
