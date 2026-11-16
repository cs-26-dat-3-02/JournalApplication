import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import type { Id } from "./src/types/common";
import PatientOverviewScreen from "./src/screens/patients/PatientOverviewScreen";

// Until patient search exists, the app opens the seeded example patient.
const patientId: Id = 1;
const clinicId: Id = 1;

/** The screen shown. `from` is the note to return to from a finding. */
type Route =
	| { screen: "patientOverview"};

/** Temporary navigation until a navigation library is added. */
export default function App() {
	const [route, setRoute] = useState<Route>({
		screen: "patientOverview"
	});

	return (
		<>
			{route.screen === "patientOverview" ? <PatientOverviewScreen patientId={patientId} clinicId={clinicId} />: <></>
			}
			<StatusBar style="auto" />
		</>
	);
}