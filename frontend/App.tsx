import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import JournalScreen, {
	type JournalMode,
} from "./src/screens/journal/JournalScreen";
import LogInScreen from "./src/screens/login/LogInScreen";
import type { Id } from "./src/types/common";

// Until patient search exists, the app opens the seeded example patient.
const patientId: Id = 1;

/** The screen shown. `from` is the note to return to from a finding. */
type Route =
	| { screen: "journal"; mode: JournalMode; noteId: Id | null }
	| { screen: "finding"; findingId: Id; from: Id };

export default function App() {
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
	const [route, setRoute] = useState<Route>({
		screen: "journal",
		mode: "combined",
		noteId: null,
	});

	if (loading) return null;
	if (!me) return <LogInScreen onLoginSuccess={setMe} />;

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
