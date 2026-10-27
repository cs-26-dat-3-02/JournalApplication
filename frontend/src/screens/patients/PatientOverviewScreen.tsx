import { Text, View } from "react-native";

import PatientHealthDataCard from "../Components/PatientHealthDataCard"

export default function PatientOverviewScreen() {

	let x = 72;

	return (
		<View>
			<Text style={{ fontSize: x }}>Patient</Text>
			{PatientHealthDataCard()}
		</View>
	);
}
