import React, { useMemo } from "react";
import {
	Pressable,
	StyleSheet,
	Text,
	View,
	type StyleProp,
	type ViewStyle,
} from "react-native";

import { colors, styles } from "../../styles";
import { H2} from "./HTML";
import { ChevronRightSvg, DocumentSvg, LayersSvg, PlusSvg } from "./Svg";

import type { JournalNote } from "../types/journal";

import { t } from "../i18n/index";
import { patientConsent } from "../screens/patients/PatientOverviewScreen"
import { RequireConsentCard } from "./RequireConsentCard"
import { formatDate } from "../utils/format"


// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface JournalHistoryProps {
	notes: JournalNote[] | null ,
	/** Bruges i tomtilstanden: "Start første konsultation for {name}." */
	patientName: string,
	consent: patientConsent,
	onNotePress?: (note: JournalNote) => void,
	onStartFirstNote?: () => void,
	onOpenCombined?: () => void,
	/**
	 * Undertekst under titlen, fx "Revne/fissur markeret løst · 2 aktive fund".
	 * Default er kun antal fund – send din egen for domænespecifik tekst.
	 */
	getSubtitle?: (note: JournalNote) => string,
	style?: StyleProp<ViewStyle>,
}


// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------


function defaultSubtitle(note: JournalNote): string {
	return t("journalHistory.findingsCount", { count: note.registrations.length });
}


// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function JournalHistoryRegion({
	notes,
	patientName,
	consent,
	onNotePress,
	onStartFirstNote,
	onOpenCombined,
	getSubtitle = defaultSubtitle,
	style,
}: JournalHistoryProps) {

	if (consent == "NoConsent"){
		return (<RequireConsentCard label={t("journalHistory.title")}>{t("journalHistory.emptyDescription")}</RequireConsentCard>);

	}

	// Removed sorting logic, since it's already sorted
	const sorted = useMemo(
		() =>
			[...(notes ?? [])],
		[notes],
	);

	const isEmpty = sorted.length === 0;

	return (
		<View style={[style,  {gap: 8}]}>
			<View style={{ flexDirection: "row", justifyContent: "space-between" }}>
				<H2>{t("journalHistory.title")}</H2>

				{!isEmpty && (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("journalHistory.combinedJournal")}
						onPress={onOpenCombined}
						style={({ pressed }) => [
							styles.btn,
							styles.btnSecondary,
							styles.btnSm,
							//{ marginRight: 6 },
							pressed && styles.btnSecondaryPressed,
						]}
					>
						<LayersSvg />
						<Text style={styles.btnSecondaryText}>
							{t("journalHistory.combinedJournal")}
						</Text>
					</Pressable>
				)}
			</View>


			{isEmpty  ? (
				<View style={styles.empty}>
					<DocumentSvg width={28} height={28} color="#5C5C5C" />

					<View style={css.emptyText}>
						<H2>{t("journalHistory.emptyTitle")}</H2>
						<Text style={styles.hviewSub}>
							{t("journalHistory.emptyDescription", { name: patientName })}
						</Text>
					</View>




					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("journalHistory.startFirstNote")}
						onPress={onStartFirstNote}
						style={({ pressed }) => [
							styles.btn,
							styles.btnPrimary,
							pressed && styles.btnPrimaryPressed,
						]}
					>
						<PlusSvg color={styles.btnPrimaryText.color}/>
						<Text style={[styles.btnText, styles.btnPrimaryText]}>{t("journalHistory.startFirstNote")}</Text>
					</Pressable>
				</View>
			) : (
				<View style={{gap: 16}}>
					{sorted.map((note) => (
						<NoteRow
							key={String(note.id)}
							note={note}
							subtitle={getSubtitle(note)}
							onPress={() => onNotePress?.(note)}
						/>
					))}
				</View>
			)}
		</View>
	);
}


// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------

function NoteRow({
	note,
	subtitle,
	onPress,
}: {
	note: JournalNote;
	subtitle: string;
	onPress: () => void;
}) {
	const approved = note.state === "approved";
	const corrected = note.corrections.length > 0;

	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			style={({ pressed }) => [css.row, pressed && css.rowPressed]}
		>
			<View style={css.dateCol}>
				<Text style={styles.hviewStrong}>{formatDate(note.createdDate)}</Text>
				<Text style={styles.hviewSub}>{note.author.firstName + " " + note.author.lastName}</Text>
			</View>

			<View style={css.mainCol}>
				<Text style={styles.hviewStrong}>{t(`journalHistory.${note.title}`)}</Text>
				<Text style={styles.hviewSub}>{subtitle}</Text>
			</View>

			<View style={css.badges}>
				{corrected && (
					<View style={[styles.chip, styles.chipApproved]}>
						<Text style={styles.chipApprovedText}>{t("journalHistory.corrected")}</Text>
					</View>
				)}
				<View style={[styles.chip, approved ? styles.chipApproved : styles.chipDraft]}>
					<Text style={[styles.chipText, approved ? styles.chipApprovedText : styles.chipDraftText]}>
						{approved ? t("journalHistory.approved") : t("journalHistory.draft")}
					</Text>
				</View>
				<ChevronRightSvg />
			</View>
		</Pressable>
	);
}


// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------

const DARK = "#2B2B2B";
const MUTED = "#6B6B6B";

const css = StyleSheet.create({
	dateCol: {
		minWidth: 120,
		gap: 2,
	},
	mainCol: {
		flex: 1,
		flexBasis: 180,
		gap: 2,
	},
	emptyPanel: {
		alignItems: "center",
		gap: 20,
		paddingVertical: 40,
		paddingHorizontal: 20,
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: "dashed",
		borderColor: "#D9D9D9",
		backgroundColor: "#FFFFFF",
	},
	emptyText: {alignItems: "center", gap: 8},
		badges: {
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
		marginLeft: "auto",
	},
		row: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 16,
		paddingVertical: 18,
		paddingHorizontal: 20,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: "#E6E6E6",
		backgroundColor: "#FFFFFF",
	},
	rowPressed: {
		opacity: 0.7,
	},
})