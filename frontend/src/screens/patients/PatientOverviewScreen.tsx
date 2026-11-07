import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View, ScrollView } from "react-native"

import { PatientBar, HealthDataCard, MasterDataCard, ConsentBanner } from "../../components/Components"
import { styles, colors } from "../../../styles"
import { Patient } from "../../types/organisation"
import { getPatientOverview } from "../../api/patientAdministration"
import { PatientOverview } from "../../types/organisation"
import { Id } from "../../types/common";
import { t } from "../../i18n";
import { patientPlaceholder, patientOverviewPlaceholder } from "../../Placeholders/Patients"



export type PatientOverviewMode = "NoConsent" | "Consented";

interface Props {
	patientId: Id;
	initalMode?: PatientOverviewMode
}

export default function PatientOverviewScreen({ patientId, initalMode = "NoConsent" }: Props) {


	const [overview, setOverview] = useState<PatientOverview | null>(null);
	const [error, setError] = useState(false);
	const [mode, setMode] = useState<PatientOverviewMode>(initalMode);

	const load = useCallback(async () => {
		try {
			const data = await getPatientOverview(patientId);
			if (data.patient.consentSignature?.trim() != "")
				setMode("Consented");

			setOverview(data);
		} catch {
			//setError(true);
			//! Testing purposes only
			setOverview(patientOverviewPlaceholder)
			setMode("Consented");
			setError(false);
			console.log("Debugging")

		}
	}, [patientId]);

	useEffect(() => {
		load();
	}, [load]);


	//! Error occured
	if (error) {
		return (
			<View style={[styles.screen, styles.page]}>
				<Text style={[styles.text, styles.muted]}>
					{t("patientOverview.loadError")}
				</Text>
			</View>
		);
	}

	if (overview === null) {
		return (
			<View style={[styles.screen, styles.page]}>
				<ActivityIndicator color={colors.accent} />
			</View>
		);

	}


	let x = 72;
	const AppBar = ({ }) => {
		return (<Text> Hello </Text>);
	}


	return (
		<View style={{ flex: 1 }}>
			<AppBar />
			<ScrollView contentContainerStyle={styles.page}>
				{	/*Patient Header */}
				{/* <PatientHeader patient={patient} /> */}
				<PatientBar overview={overview} />

				<ConsentBanner patientName={overview.patient.firstName + " " + overview.patient.lastName} deletionDate="hvor obevare vi deletion date" mode={mode} />

				{/*Left side Cards*/}
				<View style={styles.stack}>
					<MasterDataCard patient={overview.patient} mode={mode} />
					<HealthDataCard patient={overview.patient} mode={mode} lastUpdatedAt={overview.patient.lastActivity} onEditPress={() => console.log("debug")} />
				</View>
			</ScrollView>
		</View>
	);
}
