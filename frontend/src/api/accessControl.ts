import { ApiError, get, post } from "./http";
import type { Role, UserData } from "../types/organisation";

type LockScreenHandler = () => void;
let onLockScreen: LockScreenHandler | null = null;

export function setOnLockScreen(handler: LockScreenHandler | null): void {
    onLockScreen = handler;
}

/** The backend sends the role as the Java enum name, e.g. `SYSTEM_ADMIN`. */
function toUserData(data: UserData): UserData {
    const role = data.role
        .toLowerCase()
        .replace(/_(\w)/g, (_, c: string) => c.toUpperCase()) as Role;
    return { ...data, role };
}

export async function logIn(email: string, password: string,): Promise<UserData> {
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

export async function logOut(): Promise<void> {
    await post<void>("/user/logout", {})
}

export async function lock(): Promise<void> {
    await post<void>("/user/access/lock", {});
    onLockScreen?.();
}

export async function unlock(password: string): Promise<void> {
    await post<void>("/user/access/unlock", { password });
}

export async function acceptInvitation(
    token: string,
    password: string,
): Promise<UserData> {
    throw new Error("Not implemented");
}
