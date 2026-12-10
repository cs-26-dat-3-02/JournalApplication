import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Platform } from "react-native";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { useLanguage } from "./src/i18n";
import ConsentScreen from "./src/screens/consent/ConsentScreen";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import JournalScreen, {
	type JournalMode,
} from "./src/screens/journal/JournalScreen";
import LogInScreen from "./src/screens/login/LogInScreen";
import SystemAdministrationScreen from "./src/screens/system/SystemAdministrationScreen";
import type { Id } from "./src/types/common";

// Until patient search exists, the app opens the seeded example patient.
const patientId: Id = 1;

/** The screen shown. `from` is the note to return to from a finding. */
type Route =
	| { screen: "journal"; mode: JournalMode; noteId: Id | null }
	| { screen: "finding"; findingId: Id; from: Id };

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
	useLanguage(); // re-renders every screen when the language changes
	const [route, setRoute] = useState<Route>({
		screen: "journal",
		mode: "combined",
		noteId: null,
	});

	if (loading) return null;
	if (!me) return <LogInScreen onLoginSuccess={setMe} />;
	if (me.role === "systemAdmin") return <SystemAdministrationScreen />;

	return route.screen === "journal" ? (
		<JournalScreen
			key={`${route.mode}-${route.noteId}`}
			patientId={patientId}
			initialMode={route.mode}
			initialNoteId={route.noteId}
			onOpenFinding={(findingId, from) =>
				setRoute({ screen: "finding", findingId, from })
			}
		/>
	) : (
		<FindingDevelopmentScreen
			patientId={patientId}
			findingId={route.findingId}
			onBack={() =>
				setRoute({ screen: "journal", mode: "notes", noteId: route.from })
			}
			onOpenNote={(noteId) =>
				setRoute({ screen: "journal", mode: "notes", noteId })
			}
		/>
	);
}
