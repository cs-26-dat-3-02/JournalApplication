import { StatusBar } from "expo-status-bar";
import { useState, useEffect } from "react";
import { Platform, View } from "react-native";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { styles } from "./styles";
import { useLanguage } from "./src/i18n";
import ConsentScreen from "./src/screens/consent/ConsentScreen";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import JournalScreen, {
	type JournalMode,
} from "./src/screens/journal/JournalScreen";
import LogInScreen from "./src/screens/login/LogInScreen";
import ProfileScreen from "./src/screens/profile/ProfileScreen";
import AppHeader, { type ProfileMenuItem } from "./src/components/AppHeader";
import { getProfile } from "./src/api/profileAdministration";
import { logOut } from "./src/api/accessControl";
import type { PersonData } from "./src/types/organisation";
import SystemAdministrationScreen from "./src/screens/system/SystemAdministrationScreen";
import type { Id } from "./src/types/common";


// Until patient search exists, the app opens the seeded example patient.
const patientId: Id = 1;

/** The screen shown. `from` is the note to return to from a finding. */
type Route =
	| {
		screen: "journal";
		mode: JournalMode;
		noteId: Id | null;
	}
	| {
		screen: "finding";
		findingId: Id;
		from: Id;
	}
	| {
		screen: "profile";
	};

/**
 * Checks if the web address asks for the consent screen on its own
 * (`?screen=consent` or `/consent`).
 *
 * @returns `active` if it does, and the `patientId` from the address, or `null`
 * if it is missing or not valid. Always inactive outside the web.
 */
function getConsentPreviewParams(): {
	active: boolean;
	patientId: number | null;
} {
	if (Platform.OS !== "web" || typeof window === "undefined") {
		return { active: false, patientId: null };
	}
	const params = new URLSearchParams(window.location.search);
	const active =
		params.get("screen") === "consent" ||
		window.location.pathname === "/consent";
	const rawId = params.get("patientId");
	const parsedId = rawId ? Number(rawId) : Number.NaN;
	return {
		active,
		patientId: Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null,
	};
}

/** Shows the consent preview if the web address asks for it, otherwise the app. */
export default function App() {
	const preview = getConsentPreviewParams();
	const [previewKey, setPreviewKey] = useState(0);

	if (preview.active) {
		return (
			<ConsentScreen
				key={previewKey}
				patientId={preview.patientId ?? 1}
				patientFirstName="Navn"
				patientFullName="Navn Navnesen"
				clinicName="Kliniknavn"
				retentionYears={5}
				onSubmitConsent={
					preview.patientId
						? undefined
						: async () => {
							// Local UI preview mode when no ?patientId=<id> is given.
						}
				}
				onComplete={() => setPreviewKey((k) => k + 1)}
			/>
		);
	}

	return (
		<AuthProvider>
			<Screens />
			<StatusBar style="auto" />
		</AuthProvider>
	);
}

/** Temporary navigation until a navigation library is added. */
function Screens() {
	const { me, loading, setMe } = useAuth();

	useLanguage();

	const [route, setRoute] = useState<Route>({
		screen: "journal",
		mode: "combined",
		noteId: null,
	});

	const [previousRoute, setPreviousRoute] = useState<Route>({
		screen: "journal",
		mode: "combined",
		noteId: null,
	});

	const [profile, setProfile] = useState<PersonData | null>(null);

	// Fetch the authenticated user's information.
	useEffect(() => {
		if (!me) {
			setProfile(null);
			return;
		}

		let active = true;

		getProfile()
			.then((data) => {
				if (active) setProfile(data);
			})
			.catch((error) => {
				console.error("Could not load profile:", error);
			});

		return () => {
			active = false;
		};
	}, [me?.email]);

	/** Opens the profile while remembering the previous screen. */
	function openProfile() {
		if (route.screen !== "profile") {
			setPreviousRoute(route);
		}

		setRoute({ screen: "profile" });
	}

	/** Returns to the screen that was open before the profile. */
	function closeProfile() {
		setRoute(previousRoute);
	}

	/** Returns to the main journal screen. */
	function goHome() {
		setRoute({
			screen: "journal",
			mode: "combined",
			noteId: null,
		});
	}

	/** Logs out through the backend before clearing authentication. */
	async function handleLogout() {
		try {
			await logOut();
			setMe(null);
			setProfile(null);
			goHome();
		} catch (error) {
			console.error("Logout failed:", error);
		}
	}

	/** Handles selections from the AppHeader profile menu. */
	function handleMenuSelect(item: ProfileMenuItem) {
		switch (item) {
			case "profile":
			case "preferences":
				openProfile();
				break;

			case "logOut":
				void handleLogout();
				break;

			case "activity":
			case "help":
				// Not implemented yet.
				break;
		}
	}

	if (loading) return null;

	if (!me) {
		return <LogInScreen onLoginSuccess={setMe} />;
	}

	return (
		<View style={styles.screen}>
			{/* Shared application header */}
			<AppHeader
				clinicName={
					me.role === "systemAdmin"
						? "Innowell"
						: "Fodklinikken"
				}
				firstName={profile?.firstName ?? ""}
				lastName={profile?.lastName ?? ""}
				userRole={me.role}
				onHomePress={goHome}
				onSettingsPress={openProfile}
				onMenuSelect={handleMenuSelect}
				settingsActive={route.screen === "profile"}
			/>

			{/* Profile */}
			{route.screen === "profile" ? (
				<ProfileScreen
					onBack={closeProfile}
					onProfileUpdated={() => {
						getProfile()
							.then(setProfile)
							.catch((error) => {
								console.error("Could not refresh profile:", error);
							});
					}}
				/>
			) : me.role === "systemAdmin" ? (
				<SystemAdministrationScreen />
			) : route.screen === "journal" ? (
				<JournalScreen
					key={`${route.mode}-${route.noteId}`}
					patientId={patientId}
					initialMode={route.mode}
					initialNoteId={route.noteId}
					onOpenFinding={(findingId, from) =>
						setRoute({
							screen: "finding",
							findingId,
							from,
						})
					}
				/>
			) : (
				<FindingDevelopmentScreen
					patientId={patientId}
					findingId={route.findingId}
					onBack={() =>
						setRoute({
							screen: "journal",
							mode: "notes",
							noteId: route.from,
						})
					}
					onOpenNote={(noteId) =>
						setRoute({
							screen: "journal",
							mode: "notes",
							noteId,
						})
					}
				/>
			)}
		</View>
	);
}
