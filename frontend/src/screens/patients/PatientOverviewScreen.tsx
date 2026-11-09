import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View, ScrollView, StyleSheet } from "react-native"

import { PatientBar, HealthDataCard, MasterDataCard, ConsentBanner, ConsentCard, ShortDescriptionCard } from "../../components/Components"
import { styles, colors } from "../../../styles"
import { Patient } from "../../types/organisation"
import { getPatientOverview } from "../../api/patientAdministration"
import { PatientOverview } from "../../types/organisation"
import { Id } from "../../types/common";
import { t } from "../../i18n";
import { patientPlaceholder, patientOverviewPlaceholder } from "../../Placeholders/Patients"

// --------------------------------------------------------------------------
// TODO
// --------------------------------------------------------------------------

// TODO: figure out what fonts to use

// TODO: add the header bar

// TODO: figure out how to get Retention period

// TODO: figure out how to get active findings
// TODO: figure out how to get closed findings
// TODO: create Active findings

// TODO: create journal history



// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------


export type PatientOverviewMode = "NoConsent" | "Consented";

interface Props {
	patientId: Id;
	initalMode?: PatientOverviewMode
}


// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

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
		<View style={styles.screen}>
			<AppBar />
			<ScrollView style={styles.page}>
				{	/*Patient Header */}
				{/* <PatientHeader patient={patient} /> */}
				<PatientBar overview={overview} />

				<ConsentBanner patientName={overview.patient.firstName + " " + overview.patient.lastName} deletionDate="hvor obevare vi deletion date" mode={mode} />

				{/*Left side Cards*/}
				<View style={css.gSide}>
					<View style={[css.sidebar, styles.stack]}>
						<MasterDataCard patient={overview.patient} mode={mode} />
						<HealthDataCard patient={overview.patient} mode={mode} lastUpdatedAt={overview.patient.lastActivity} onEditPress={() => console.log("debug")} />
						<ConsentCard mode={mode} signedAt="12.01.2000" />
					</View>
					<View style={[css.content, styles.stack]}>
						<ShortDescriptionCard mode={mode} description={overview.patient.shortDescription} lastActivity={overview.patient.lastActivity} />
					</View>

				</View>
			</ScrollView>
		</View>
	);
}

// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------

const css = StyleSheet.create({
	gSide: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'flex-start',
		gap: 24,
		width: '100%',
	},

	sidebar: {
		width: 460,
		maxWidth: '100%',
		flexShrink: 0,
	},

	content: {
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 320,
	},
});