import type { UserAccount } from "../types/organisation";

export async function logIn(
	email: string,
	password: string,
): Promise<UserAccount> {
	throw new Error("Not implemented");
}

export async function logOut(): Promise<void> {
	throw new Error("Not implemented");
}

export async function lockScreen(): Promise<void> {
	throw new Error("Not implemented");
}

export async function unlock(password: string): Promise<boolean> {
	throw new Error("Not implemented");
}

export async function acceptInvitation(
	token: string,
	password: string,
): Promise<UserAccount> {
	throw new Error("Not implemented");
}
