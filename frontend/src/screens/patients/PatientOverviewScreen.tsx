import { useCallback, useEffect, useState } from "react";
import {
	ActivityIndicator,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { getClinicOverview } from "../../api/clinicAdministration";
import {
	type ExportContent,
	type ExportFormat,
	exportPersonalData,
	getPatientOverview,
} from "../../api/patientAdministration";
import {
	ActiveFindingsRegion,
	AppHeader,
	ConsentBanner,
	ConsentCard,
	HealthDataCard,
	JournalHistoryRegion,
	MasterDataCard,
	PatientBar,
	ShortDescriptionCard,
} from "../../components/Components";
import { H2, H3 } from "../../components/HTML";
import Icon from "../../components/Icon";
import { t } from "../../i18n";
import type { Id } from "../../types/common";
import type { ClinicOverview, PatientOverview } from "../../types/organisation";
import { formatDate } from "../../utils/format";
import { saveFile } from "../../utils/saveFile";
import EditPatientScreen from "./EditPatientScreen";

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

export type PatientConsent = "NoConsent" | "Consented";
export type PatientOverviewMode = "Overview" | "Edit";

interface Props {
	patientId: Id;
	clinicId: Id;
	onDeleted?: () => void;
}

interface CheckBoxProps {
	label: string;
	onChecked: () => void;
	isChecked: boolean;
}

interface ExportContains {
	contents: ExportContent[];
	format: ExportFormat;
}

// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

/** Overview of one patient. */
export default function PatientOverviewScreen({ patientId, clinicId }: Props) {
	const [patientOverview, setPatientOverview] =
		useState<PatientOverview | null>(null);
	const [clinicOverview, setClinicOverview] = useState<ClinicOverview | null>(
		null,
	);
	const [patientOverviewScreen, setPatientOverviewScreen] =
		useState<PatientOverviewMode>("Overview");

	const [error, setError] = useState(false);
	const [consent, setConsnet] = useState<PatientConsent>("NoConsent");

	const [exportModal, setExportModal] = useState(false);
	const [exportContains, setExportContent] = useState<ExportContains>({
		contents: [],
		format: "pdf",
	});
	const [exportFailed, setExportFailed] = useState(false);

	/** Loads the patient and the clinic. */
	const load = useCallback(async () => {
		try {
			const patient = await getPatientOverview(patientId);
			setPatientOverview(patient);

			if (patient.patient.state === "active") setConsnet("Consented");

			const clinic = await getClinicOverview(clinicId);
			setClinicOverview(clinic);
		} catch {
			setError(true);
		}
	}, [patientId, clinicId]);

	useEffect(() => {
		load();
	}, [load]);

	/**
	 * Exports the patient's data and saves it as a file.
	 *
	 * @param patientId - The patient.
	 * @param data - What to export, and the format.
	 */
	const handleExportData = async (patientId: Id, data: ExportContains) => {
		try {
			setExportFailed(false);

			const file = await exportPersonalData(
				patientId,
				data.contents,
				data.format,
			);
			await saveFile(file, `persondata-${patientId}.${data.format}`);
			setExportModal(false);
		} catch {
			setExportFailed(true);
		}
	};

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
		return (
			<EditPatientScreen
				patientId={patientId}
				patient={patientOverview}
				onClose={() => setPatientOverviewScreen("Overview")}
			/>
		);

	return (
		<View style={styles.screen}>
			{/* TODO: insert app header */}
			<AppHeader
				clinicName="PlaceHodler"
				firstName="So"
				lastName="Young"
				userRole="fcp"
				onHomePress={() => {
					/* Navigate to Home */
				}}
				onSettingsPress={() => {
					/* Navigate to Settings */
				}}
				onMenuSelect={(_e) => {
					/* Navigate to 'e'' */
				}}
			/>

			<ScrollView style={styles.page}>
				{/*Patient Header */}
				<View style={[styles.pageHead, { alignItems: "center" }]}>
					<View style={{ width: "75%" }}>
						<PatientBar overview={patientOverview} />
					</View>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("patientOverview.newNote")}
						style={({ pressed }) => [
							styles.btn,
							styles.btnPrimary,
							styles.btnLg,
							pressed && styles.btnPrimaryPressed,
						]}
					>
						<Icon name="plus" color={styles.btnPrimaryText.color} size={25} />
						<H2 style={[styles.btnLgText, styles.btnPrimaryText]}>
							{t("patientOverview.newNote")}
						</H2>
					</Pressable>
				</View>

				<ConsentBanner
					patientName={
						patientOverview.patient.firstName +
						" " +
						patientOverview.patient.lastName
					}
					deletionDate={incrementDateString(
						patientOverview.patient.lastActivity,
						clinicOverview.retentionPeriod,
					)}
					consent={consent}
				/>

				{/*Left side Cards*/}
				<View style={css.gSide}>
					<View style={[css.sidebar, styles.stack]}>
						<MasterDataCard
							patient={patientOverview.patient}
							consent={consent}
							onEditPress={() => setPatientOverviewScreen("Edit")}
						/>
						<HealthDataCard
							patient={patientOverview.patient}
							consent={consent}
							lastUpdatedAt={formatDate(patientOverview.patient.lastActivity)}
							onEditPress={() => setPatientOverviewScreen("Edit")}
						/>
						<ConsentCard
							consent={consent}
							signedAt={patientOverview.patient.consentDate as string}
							retentionYears={clinicOverview.retentionPeriod}
							onEditPress={() => setPatientOverviewScreen("Edit")}
							onExportPress={() => setExportModal(true)}
						/>
					</View>
					<View style={[css.content, styles.stack]}>
						<ShortDescriptionCard
							mode={consent}
							description={patientOverview.patient.shortDescription}
							lastActivity={patientOverview.patient.lastActivity}
						/>

						<ActiveFindingsRegion
							consent={consent}
							journalHistory={patientOverview.journalHistory}
						/>

						<JournalHistoryRegion
							notes={patientOverview.journalHistory}
							patientName={
								patientOverview.patient.firstName +
								" " +
								patientOverview.patient.lastName
							}
							consent={consent}
						/>
					</View>
				</View>
			</ScrollView>

			{/* export */}
			<Modal
				transparent
				animationType="fade"
				visible={exportModal}
				onRequestClose={() => setExportModal(false)}
			>
				<View style={styles.dialog}>
					<View style={styles.dialogPanel}>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("patientOverview.cancel")}
							onPress={() => setExportModal(false)}
							style={({ pressed }) => [
								styles.iconBtn,
								styles.dialogClose,
								pressed && styles.iconBtnPressed,
							]}
						>
							<Icon name="x" color={colors.textStrong} size={30} />
						</Pressable>

						<View
							style={[
								styles.chip,
								{
									borderRadius: 22,
									width: 44,
									height: 44,
									backgroundColor: colors.accentSoft,
								},
							]}
						>
							<Icon name="download" color={colors.accent} size={30} />
						</View>

						<Text style={[styles.h2, styles.dialogTitle]}>
							{t("patientOverview.exportDataTitle")}
						</Text>

						<Text style={[styles.text, styles.muted]}>
							{t("patientOverview.exportDataSub", {
								name: `${patientOverview.patient.firstName} ${patientOverview.patient.lastName}`,
							})}
						</Text>

						<CheckBox
							label={t("patientOverview.exportDataMaster")}
							onChecked={() =>
								setExportContent({
									...exportContains,
									contents: toggleElement(
										exportContains.contents,
										"masterAndHealthData",
									),
								})
							}
							isChecked={
								exportContains.contents.indexOf("masterAndHealthData") > -1
							}
						/>

						<CheckBox
							label={t("patientOverview.exportDataNote")}
							onChecked={() =>
								setExportContent({
									...exportContains,
									contents: toggleElement(
										exportContains.contents,
										"journalNotes",
									),
								})
							}
							isChecked={exportContains.contents.indexOf("journalNotes") > -1}
						/>

						<CheckBox
							label={t("patientOverview.exportDataPicture")}
							onChecked={() =>
								setExportContent({
									...exportContains,
									contents: toggleElement(
										exportContains.contents,
										"imagesAndFindings",
									),
								})
							}
							isChecked={
								exportContains.contents.indexOf("imagesAndFindings") > -1
							}
						/>

						<CheckBox
							label={t("patientOverview.exportDataConsent")}
							onChecked={() =>
								setExportContent({
									...exportContains,
									contents: toggleElement(exportContains.contents, "consent"),
								})
							}
							isChecked={exportContains.contents.indexOf("consent") > -1}
						/>

						<Text style={styles.fieldLabel}>
							{t("patientOverview.exportDataFormat")}
						</Text>

						<View style={[styles.seg, { width: "100%" }]}>
							<Pressable
								accessibilityRole="radio"
								onPress={() => {
									setExportContent({ ...exportContains, format: "pdf" });
								}}
								style={[
									styles.seg,
									exportContains.format === "pdf" && styles.segItemOn,
								]}
							>
								<H3
									style={[
										styles.segText,
										exportContains.format === "pdf" && styles.segTextOn,
										{ padding: 6 },
									]}
								>
									{t("patientOverview.exportDataFormatPDF")}
								</H3>
							</Pressable>

							<Pressable
								accessibilityRole="radio"
								onPress={() => {
									setExportContent({ ...exportContains, format: "zip" });
								}}
								style={[
									styles.seg,
									exportContains.format === "zip" && styles.segItemOn,
								]}
							>
								<H3
									style={[
										styles.segText,
										exportContains.format === "zip" && styles.segTextOn,
										{ padding: 6 },
									]}
								>
									{t("patientOverview.exportDataFormatZip")}
								</H3>
							</Pressable>
						</View>

						<View style={styles.dialogActions}>
							{(exportFailed ? exportFailed : null) && (
								<Text style={styles.hviewSub}>
									{t("patientOverview.exportDataFailed")}
								</Text>
							)}
							<Pressable
								accessibilityRole="button"
								onPress={() => {
									setExportModal(false);
								}}
								style={({ pressed }) => [
									styles.btn,
									styles.btnSecondary,
									pressed && styles.btnSecondaryPressed,
								]}
							>
								<Text style={[styles.btnText, styles.btnSecondaryText]}>
									{t("patientOverview.cancel")}
								</Text>
							</Pressable>

							<Pressable
								accessibilityRole="button"
								onPress={() => {
									handleExportData(patientId, exportContains);
								}}
								style={({ pressed }) => [
									styles.btn,
									styles.btnPrimary,
									pressed && styles.btnDarkPressed,
								]}
							>
								<Icon
									name="download"
									color={styles.btnPrimaryText.color}
									size={25}
								/>
								<Text style={[styles.btnText, styles.btnPrimaryText]}>
									{t("patientOverview.export")}
								</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

// --------------------------------------------------------------------------
// Helper
// --------------------------------------------------------------------------

/**
 * Adds years to a date.
 *
 * @param date - The date.
 * @param add - Years to add.
 * @returns The new date as `yyyy-MM-dd`.
 */
function incrementDateString(date: string, add: number) {
	const d: Date = new Date(date);
	d.setFullYear(d.getFullYear() + add);
	return d.toISOString().substring(0, 10);
}

/**
 * Adds a value to a list, or removes it if it is there.
 *
 * @typeParam T - The type of the values.
 * @param arr - The list.
 * @param key - The value.
 * @returns A new list.
 */
function toggleElement<T>(arr: T[], key: T): T[] {
	const present = arr.indexOf(key);
	if (present === -1) return [...arr, key];
	return [...arr.filter((_, i) => i !== present)];
}

/** A checkbox with a label. */
function CheckBox({ label, onChecked, isChecked }: CheckBoxProps) {
	return (
		<Pressable
			accessibilityRole="checkbox"
			onPress={onChecked}
			style={styles.check}
		>
			{
				<View style={[styles.checkBox, isChecked && styles.checkBoxOn]}>
					{isChecked && (
						<Icon name="check" color={colors.textInverse} size={30} />
					)}
				</View>
			}
			<H3 style={styles.checkText}>{label}</H3>
		</Pressable>
	);
}

// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------

const css = StyleSheet.create({
	gSide: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "flex-start",
		gap: 24,
		width: "100%",
	},

	sidebar: {
		width: 460,
		maxWidth: "100%",
		flexShrink: 0,
	},

	content: {
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 320,
	},
});
