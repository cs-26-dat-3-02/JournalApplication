import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View, ScrollView } from "react-native"

import { PatientHeader, PatientHealthDataCard, PatientBar } from "../../components/Components"
import { styles, colors } from "../../../styles"
import { Patient } from "../../types/organisation"
import { getPatientOverview } from "../../api/patientAdministration"
import { PatientOverview } from "../../types/organisation"
import { Id } from "../../types/common";
import { t } from "../../i18n";



export type OverviewMode = "NoConsent" | "Consented";

interface Props {
	patientId: Id;
	initalMode?: OverviewMode
}

export default function PatientOverviewScreen({ patientId, initalMode = "NoConsent" }: Props) {


	const [overview, setOverview] = useState<PatientOverview | null>(null);
	const [error, setError] = useState(false);
	const [mode, setMode] = useState<OverviewMode>(initalMode);

	const load = useCallback(async () => {
		try {
			const data = await getPatientOverview(patientId);
			setOverview(data);
		} catch {
			setError(true);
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

	if (overview.patient.consentSignature != "")
		setMode("Consented");

	/* Retrive Patient data*/
	// let overview: PatientOverview = await getPatientOverview();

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


				{/*Left side Cards*/}
				<PatientHealthDataCard overview={overview} />

			</ScrollView>
		</View>
	);
}
