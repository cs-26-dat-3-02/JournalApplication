import { ApiError, get, post } from "./http";
import type { UserData } from "../types/organisation";

export async function logIn(email: string, password: string,): Promise<UserData> {
    return await post<UserData>("/user/login", { email, password })
}

/**
 * Asks the backend who the session cookie belongs to.
 *
 * @returns The logged-in user, or `null` if there is no valid session.
 * @throws ApiError for other errors than a missing session.
 */
export async function getMe(): Promise<UserData | null> {
    try {
        return await get<UserData>("/user/me");
    } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403))
            return null;
        throw e;
    }
}

export async function logOut(): Promise<void> {
    await post<void>("/user/logout", {})
}

export async function lockScreen(): Promise<void> {
    await post<void>("/user/lock", {});
}

export async function unlock(password: string): Promise<void> {
    await post<void>("/user/unlock", { password });
}

export async function acceptInvitation(
    token: string,
    password: string,
): Promise<UserData> {
    throw new Error("Not implemented");
}
