import { post } from "./http";
import type { UserData } from "../types/organisation";

type LockScreenHandler = () => void;
let onLockScreen: LockScreenHandler | null = null;

export function setOnLockScreen(handler: LockScreenHandler | null): void {
    onLockScreen = handler;
}

export async function logIn(email: string, password: string,): Promise<UserData> {
    return await post<UserData>("/user/login", { email, password })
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
