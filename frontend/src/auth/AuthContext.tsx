import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
} from "react";
import { getMe } from "../api/accessControl";
import type { UserData } from "../types/organisation";

type Auth = {
	/** The logged-in user, or `null` when nobody is logged in. */
	me: UserData | null;
	/** True until the app has asked the backend whether a session exists. */
	loading: boolean;
	setMe: (me: UserData | null) => void;
};

const AuthContext = createContext<Auth | null>(null);

/**
 * Holds the logged-in user for every screen below it. The session itself is
 * the backend's cookie, so on start the user is fetched again from `/user/me`
 * instead of being stored on the device.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
	const [me, setMe] = useState<UserData | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		getMe()
			.then(setMe)
			.catch(() => setMe(null))
			.finally(() => setLoading(false));
	}, []);

	return (
		<AuthContext.Provider value={{ me, loading, setMe }}>
			{children}
		</AuthContext.Provider>
	);
}

/**
 * Gets the logged-in user and the functions to change it from the nearest `AuthProvider`.
 *
 * @returns The user and the functions.
 * @throws Error if it is used outside an `AuthProvider`.
 */
export function useAuth(): Auth {
	const auth = useContext(AuthContext);
	if (!auth) throw new Error("useAuth must be used inside AuthProvider");
	return auth;
}
