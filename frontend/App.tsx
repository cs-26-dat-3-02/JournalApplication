import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import ConsentScreen from "./src/screens/consent/ConsentScreen";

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
		<View style={styles.container}>
			<Text>Open up App.tsx to start working on your app!</Text>
			<StatusBar style="auto" />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#fff",
		alignItems: "center",
		justifyContent: "center",
	},
});
