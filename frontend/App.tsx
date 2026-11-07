import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import PatientOverviewScreen, { PatientOverviewMode } from "./src/screens/patients/PatientOverviewScreen"

import type { Id } from "./src/types/common";

// Until patient search exists, the app opens the seeded example patient.
const patientId: Id = 1;

/** The screen shown. `from` is the note to return to from a finding. */
type Route =
	| { screen: "PatientOverview"; mode: PatientOverviewMode; noteId: Id | null }

/** Temporary navigation until a navigation library is added. */
export default function App() {
	const [route, setRoute] = useState<Route>({
		screen: "PatientOverview",
		mode: "NoConsent",
		noteId: null,
	});

	return (
		<>
			<PatientOverviewScreen
				key={`${route.mode}-${route.noteId}`}
				patientId={patientId} />
		</>
	);
}
