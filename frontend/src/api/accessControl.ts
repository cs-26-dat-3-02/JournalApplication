import { post } from "./http";
import type { UserData } from "../types/organisation";

export async function logIn(email: string, password: string,): Promise<UserData> {
    return await post<UserData>("/user/login", { email, password })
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
