import { Text, View, ScrollView } from "react-native"

import { PatientHeader, PatientHealthDataCard } from "../../components/Components"
import { styles } from "../../../styles"
import { Patient } from "../../types/organisation"
import { patientPlaceholder } from "../../Placeholders/Patients"
// import { getPatientOverview } from "../../api/patientAdministration"
// import { PatientOverview } from "../../types/organisation"

export default function PatientOverviewScreen() {

	/* Retrive Patient data*/

	//let patient: PatientOverview = await getPatientOverview(0);
	let patient: Patient = patientPlaceholder;

	let x = 72;
	const AppBar = ({ }) => {
		return (<Text> Hello </Text>);
	}


	return (
		<View style={{ flex: 1 }}>
			<AppBar />
			<ScrollView contentContainerStyle={styles.page}>
				{	/*Patient Header */}
				<PatientHeader patient={patient} />


				{/*Left side Cards*/}
				<PatientHealthDataCard healthEntires={patient.healthEntries} lastChanged={patient.lastActivity} />

			</ScrollView>
		</View>
	);
}
