import type { Role, UserData } from "../types/organisation";
import { ApiError, get, post } from "./http";

type LockScreenHandler = () => void;
let onLockScreen: LockScreenHandler | null = null;

/**
 * Sets the function that `lock` calls to show the lock screen.
 *
 * @param handler - The function, or `null` to remove it.
 */
export function setOnLockScreen(handler: LockScreenHandler | null): void {
	onLockScreen = handler;
}

/**
 * Turns the role from the backend, e.g. `SYSTEM_ADMIN`, into the app's form, e.g. `systemAdmin`.
 *
 * @param data - The user as the backend sends it.
 * @returns The same user with the role in the app's form.
 */
function toUserData(data: UserData): UserData {
	const role = data.role
		.toLowerCase()
		.replace(/_(\w)/g, (_, c: string) => c.toUpperCase()) as Role;
	return { ...data, role };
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
	return toUserData(await post<UserData>("/user/login", { email, password }));
}

/**
 * Asks the backend who the session cookie belongs to.
 *
 * @returns The logged-in user, or `null` if there is no valid session.
 * @throws ApiError for other errors than a missing session.
 */
export async function getMe(): Promise<UserData | null> {
	try {
		const me = await get<UserData | null>("/user/me");
		return me && toUserData(me);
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

/** Locks the session and shows the lock screen. */
export async function lock(): Promise<void> {
	await post<void>("/user/access/lock", {});
	onLockScreen?.();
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
