import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Platform, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { colors } from "./styles";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import ConsentScreen from "./src/screens/consent/ConsentScreen";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import JournalScreen, {
	type JournalMode,
} from "./src/screens/journal/JournalScreen";
import LogInScreen from "./src/screens/login/LogInScreen";
import { useLanguage } from "./src/i18n";
import SystemAdministrationScreen from "./src/screens/system/SystemAdministrationScreen";
import type { Id } from "./src/types/common";

// Until patient search exists, the app opens the seeded example patient.
const patientId: Id = 1;

/** The screen shown. `from` is the note to return to from a finding. */
type Route =
	| { screen: "journal"; mode: JournalMode; noteId: Id | null }
	| { screen: "finding"; findingId: Id; from: Id };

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
		<SafeAreaProvider>
			<SafeAreaView edges={["top"]} style={safe.top}>
				<SafeAreaView edges={["left", "right", "bottom"]} style={safe.rest}>
					<AuthProvider>
						<Screens />
						<StatusBar style="auto" />
					</AuthProvider>
				</SafeAreaView>
			</SafeAreaView>
		</SafeAreaProvider>
	);
}

// Keeps the app clear of the status bar, the camera cutout and the gesture bar, since the app
// is drawn under them. The top gets the header's color and the rest the page color.
const safe = StyleSheet.create({
	top: { flex: 1, backgroundColor: colors.surface },
	rest: { flex: 1, backgroundColor: colors.background },
});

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
