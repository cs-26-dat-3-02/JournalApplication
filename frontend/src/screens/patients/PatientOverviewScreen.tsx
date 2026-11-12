import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View, ScrollView, StyleSheet } from "react-native"

import { PatientBar, HealthDataCard, MasterDataCard, ConsentBanner, ConsentCard, ShortDescriptionCard, AppHeader, JournalHistoryRegion } from "../../components/Components"
import { styles, colors } from "../../../styles"
import { ClinicOverview, Patient } from "../../types/organisation"
import { getPatientOverview } from "../../api/patientAdministration"
import { PatientOverview } from "../../types/organisation"
import { Id } from "../../types/common";
import { t } from "../../i18n";
import { patientPlaceholder, patientOverviewPlaceholder } from "../../Placeholders/Patients"
import { clinicOverviewPlaceholder } from "../../Placeholders/Clinic"

import { getClinicOverview } from "../../api/clinicAdministration";
import { RequireConsentCard } from "../../components/RequireConsentCard";

// --------------------------------------------------------------------------
// TODO
// --------------------------------------------------------------------------

// TODO: figure out what fonts to use

// TODO: Fix getClinicOverview in the backend. FIXED?
// TODO: Figure out how to get the lastActivity author

// TODO: add the header bar

// TODO: figure out how to get active findings. They are in PatientOverview
// TODO: figure out how to get closed findings. Make a new function to get wither all findings or just closed findings
// TODO: create Active findings panel



// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------


export type PatientOverviewMode = "NoConsent" | "Consented";

interface Props {
	patientId: Id;
	clinicId: Id;
	initalMode?: PatientOverviewMode
}


// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

export default function PatientOverviewScreen({ patientId, clinicId, initalMode = "NoConsent" }: Props) {


	const [patientOverview, setPatientOverview] = useState<PatientOverview | null>(null);
	const [clinicOverview, setClinicOverview] = useState<ClinicOverview | null>(null);

	const [error, setError] = useState(false);
	const [mode, setMode] = useState<PatientOverviewMode>(initalMode);

	const load = useCallback(async () => {
		try {
			const patient = await getPatientOverview(patientId);
			setPatientOverview(patient);

			if (patient.patient.consentSignature?.trim() != "")
				setMode("Consented");

			const clinic = await getClinicOverview(clinicId);
			setClinicOverview(clinic);

		} catch {
			setError(true);

			//! Testing purposes only
			setPatientOverview(patientOverviewPlaceholder)
			setClinicOverview(clinicOverviewPlaceholder);

			setMode("Consented");

			setError(false);
			console.log("Debugging")
			//!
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

	if (patientOverview === null || clinicOverview === null) {
		return (
			<View style={[styles.screen, styles.page]}>
				<ActivityIndicator color={colors.accent} />
			</View>
		);

	}

	return (
		<View style={styles.screen}>
			{/* <AppHeader clinicName={clinicOverview.name} role="fcp"  /> */}
			<ScrollView style={styles.page}>
				{	/*Patient Header */}
				<PatientBar overview={patientOverview} />


				<ConsentBanner patientName={patientOverview.patient.firstName + " " + patientOverview.patient.lastName} deletionDate={incrementDateString(patientOverview.patient.lastActivity, clinicOverview.retentionPeriod)} mode={mode} />

				{/*Left side Cards*/}
				<View style={css.gSide}>
					<View style={[css.sidebar, styles.stack]}>
						<MasterDataCard patient={patientOverview.patient} mode={mode} />
						<HealthDataCard patient={patientOverview.patient} mode={mode} lastUpdatedAt={patientOverview.patient.lastActivity}/>
						<ConsentCard mode={mode} signedAt="12.01.2000" retentionYears={clinicOverview.retentionPeriod} />
					</View>
					<View style={[css.content, styles.stack]}>
						<ShortDescriptionCard mode={mode} description={patientOverview.patient.shortDescription} lastActivity={patientOverview.patient.lastActivity} />

						<RequireConsentCard label={t("activeFindings.title")}>{t("activeFindings.missingConsent")}</RequireConsentCard>

						<JournalHistoryRegion notes={patientOverview.journalHistory} patientName={patientOverview.patient.firstName + " " + patientOverview.patient.lastName} mode={mode}/>
					</View>

				</View>
			</ScrollView>
		</View>
	);
}

// --------------------------------------------------------------------------
// Helper
// --------------------------------------------------------------------------

function incrementDateString(date: string, add: number){
	let d: Date = new Date(date);
	d.setFullYear(d.getFullYear() + add);
	return d.toISOString().substring(0, 10);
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