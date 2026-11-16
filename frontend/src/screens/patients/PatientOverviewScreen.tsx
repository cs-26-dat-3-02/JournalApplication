import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View, ScrollView, StyleSheet, Pressable } from "react-native"

import { PatientBar, HealthDataCard, MasterDataCard, ConsentBanner, ConsentCard, ShortDescriptionCard, AppHeader, JournalHistoryRegion, ActiveFindingsRegion } from "../../components/Components"
import { styles, colors } from "../../../styles"
import { ClinicOverview, Patient } from "../../types/organisation"
import { getPatientOverview } from "../../api/patientAdministration"
import { PatientOverview } from "../../types/organisation"
import { Id } from "../../types/common";
import { t } from "../../i18n";
import { patientPlaceholder, patientOverviewPlaceholder } from "../../Placeholders/Patients"
import { clinicOverviewPlaceholder } from "../../Placeholders/Clinic"

import { getClinicOverview } from "../../api/clinicAdministration"
import { RequireConsentCard } from "../../components/RequireConsentCard"

import { formatDate } from "../../utils/format"
import EditPatientScreen from "./EditPatientScreen";
import { H2, H1, H3 } from "../../components/HTML";
import { PlusSvg } from "../../components/Svg";



// --------------------------------------------------------------------------
// TODO
// --------------------------------------------------------------------------

// TODO: figure out what fonts to use

// TODO: Fix getClinicOverview in the backend. FIXED?
// TODO: Figure out how to get the lastActivity author


// TODO: add behavior to findings. Requires other screens
// TODO: add behavior to journalhistory. Requires other screens
// TODO: add the header bar
// TODO: Make export of personal data

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------


export type patientConsent = "NoConsent" | "Consented";
export type patientOverviewScreen = "Overview" | "Edit";

interface Props {
	patientId: Id;
	clinicId: Id;
	onDeleted?: () => void;
}


// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

export default function PatientOverviewScreen({ patientId, clinicId, onDeleted}: Props) {


	const [patientOverview, setPatientOverview] = useState<PatientOverview | null>(null);
	const [clinicOverview, setClinicOverview] = useState<ClinicOverview | null>(null);
	const [patientOverviewScreen, setPatientOverviewScreen] = useState<patientOverviewScreen>("Overview");


	const [error, setError] = useState(false);
	const [consent, setConsnet] = useState<patientConsent>("NoConsent");

	const load = useCallback(async () => {
		try {
			const patient = await getPatientOverview(patientId);
			setPatientOverview(patient);

			if ((patient.patient.consentSignature ?? patient.patient.consentDate)?.trim() !== "")
				setConsnet("Consented");

			const clinic = await getClinicOverview(clinicId);
			setClinicOverview(clinic);

		} catch {
			setError(true);

			//! Testing purposes only
			setPatientOverview(patientOverviewPlaceholder)
			setClinicOverview(clinicOverviewPlaceholder);

			setConsnet("Consented");
			// setMode("NoConsent");

			setError(false);
			// console.log("Debugging")
			//!
		}
	}, [patientId]);

	useEffect(() => {
		load();
	}, [load]);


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

	if (patientOverviewScreen === "Edit")
	return (<EditPatientScreen patientId={patientId} patient={patientOverview} onClose={() => setPatientOverviewScreen("Overview")}/>)

	return (
		<View style={styles.screen}>
			 {/* <AppHeader clinicName={clinicOverview.name}  role="fcp"  /> */}
			<ScrollView style={styles.page}>
				{	/*Patient Header */}
				<View style={[styles.pageHead,{alignItems: "center"}]}>
					<View style={{width: "75%"}}>
						<PatientBar overview={patientOverview} />
					</View>
					<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("patientOverview.newNote")}
					style={({pressed}) => [styles.btn, styles.btnPrimary, styles.btnLg, pressed && styles.btnPrimaryPressed]}>
						<PlusSvg color={styles.btnPrimaryText.color}/>
						<H2 style={[styles.btnLgText, styles.btnPrimaryText]}>{t("patientOverview.newNote")}</H2>
					</Pressable>
				</View>


				<ConsentBanner patientName={patientOverview.patient.firstName + " " + patientOverview.patient.lastName} deletionDate={incrementDateString(patientOverview.patient.lastActivity, clinicOverview.retentionPeriod)} consent={consent} />

				{/*Left side Cards*/}
				<View style={css.gSide}>
					<View style={[css.sidebar, styles.stack]}>
						<MasterDataCard patient={patientOverview.patient} consent={consent} onEditPress={() => setPatientOverviewScreen("Edit")}/>
						<HealthDataCard patient={patientOverview.patient} consent={consent} lastUpdatedAt={formatDate(patientOverview.patient.lastActivity)} onEditPress={() => setPatientOverviewScreen("Edit")}/>
						<ConsentCard consent={consent} signedAt="12.01.2000" retentionYears={clinicOverview.retentionPeriod} onEditPress={() => setPatientOverviewScreen("Edit")}/>
					</View>
					<View style={[css.content, styles.stack]}>
						<ShortDescriptionCard mode={consent} description={patientOverview.patient.shortDescription} lastActivity={patientOverview.patient.lastActivity} />

						<ActiveFindingsRegion consent={consent} journalHistory={patientOverview.journalHistory}/>

						<JournalHistoryRegion notes={patientOverview.journalHistory} patientName={patientOverview.patient.firstName + " " + patientOverview.patient.lastName} consent={consent}/>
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