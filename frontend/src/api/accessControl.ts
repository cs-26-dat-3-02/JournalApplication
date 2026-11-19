import type { UserAccount } from "../types/organisation";

const API_BASE_URL = `http://localhost:8080/api/user`;

export async function logIn(email: string, password: string,): Promise<UserAccount> {
    const response = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText);
    }

    const userAccount: UserAccount = await response.json();
    return userAccount;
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
