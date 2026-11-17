import { StyleSheet, Text, View } from "react-native";
import AppHeader from "../../components/AppHeader";

export default function SystemAdministrationScreen() {
	return (
		<View style={styles.screen}>
			<AppHeader
				clinicName="Kliniknavn"
				firstName="Bruger"
				lastName="Brugersen"
				role="clinicAdmin"
				onHomePress={() => console.log("hjem")}
				onSettingsPress={() => console.log("indstillinger")}
				onMenuSelect={(item) => console.log(item)}
			/>
			<Text>Systeminstillinger</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#ffffff" },
});
