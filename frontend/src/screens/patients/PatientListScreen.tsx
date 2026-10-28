import { StyleSheet, Text, View } from "react-native";
import AppHeader from "../../components/AppHeader";

export default function PatientListScreen() {
	return (
		<View style={styles.screen}>
			<AppHeader
				clinicName="Kliniknavn"
				firstName="Bruger"
				lastName="Brugersen"
				role="clinicAdmin"
			/>
			<Text>Patienter</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#ffffff" },
});
