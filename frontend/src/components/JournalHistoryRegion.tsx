import {
	Pressable,
	type StyleProp,
	StyleSheet,
	Text,
	View,
	type ViewStyle,
} from "react-native";

import { colors, styles } from "../../styles";
import { t, tn } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import type { JournalNote } from "../types/journal";
import { formatDate } from "../utils/format";
import { H2 } from "./HTML";
import Icon from "./Icon";
import { RequireConsentCard } from "./RequireConsentCard";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface JournalHistoryProps {
	notes: JournalNote[] | null;
	patientName: string;
	consent: PatientConsent;
	onNotePress?: (note: JournalNote) => void;
	onStartFirstNote?: () => void;
	onOpenCombined?: () => void;
	getSubtitle?: (note: JournalNote) => string;
	style?: StyleProp<ViewStyle>;
}

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

/**
 * Makes the default subtitle of a note: how many findings were created in it.
 *
 * @param note - The note.
 * @returns The text, e.g. `2 fund oprettet`.
 */
function defaultSubtitle(note: JournalNote): string {
	return tn("journalHistory.findingsCount", note.registrations.length);
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows the patient's notes, newest first, or a button to start the first note
 * if there are none. Without consent it shows a locked card.
 */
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
	// The backend already sorts the notes, newest first.
	const sorted = notes ?? [];

	if (consent === "NoConsent") {
		return (
			<RequireConsentCard label={t("journalHistory.title")}>
				{t("journalHistory.emptyDescription", { name: patientName })}
			</RequireConsentCard>
		);
	}

	const isEmpty = sorted.length === 0;

	return (
		<View style={[style, { gap: 8 }]}>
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
							pressed && styles.btnSecondaryPressed,
						]}
					>
						<Icon name="layer" size={20} />
						<Text style={styles.btnSecondaryText}>
							{t("journalHistory.combinedJournal")}
						</Text>
					</Pressable>
				)}
			</View>

			{isEmpty ? (
				<View style={styles.empty}>
					<Icon name="file" color="#5C5C5C" size={35} />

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
						<Icon name="plus" size={30} />
						<Text style={[styles.btnText, styles.btnPrimaryText]}>
							{t("journalHistory.startFirstNote")}
						</Text>
					</Pressable>
				</View>
			) : (
				<View style={{ gap: 16 }}>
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

/** Shows one note with date, author, title and whether it is a draft, approved or corrected. */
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
				<Text style={styles.hviewSub}>
					{`${note.author.firstName} ${note.author.lastName}`}
				</Text>
			</View>

			<View style={css.mainCol}>
				<Text style={styles.hviewStrong}>
					{t(`journalHistory.${note.title}`)}
				</Text>
				<Text style={styles.hviewSub}>{subtitle}</Text>
			</View>

			<View style={css.badges}>
				{corrected && (
					<View style={[styles.chip, styles.chipApproved]}>
						<Text style={styles.chipApprovedText}>
							{t("journalHistory.corrected")}
						</Text>
					</View>
				)}
				<View
					style={[
						styles.chip,
						approved ? styles.chipApproved : styles.chipDraft,
					]}
				>
					<Text
						style={[
							styles.chipText,
							approved ? styles.chipApprovedText : styles.chipDraftText,
						]}
					>
						{approved
							? t("journalHistory.approved")
							: t("journalHistory.draft")}
					</Text>
				</View>
				<Icon name="chev" size={25} />
			</View>
		</Pressable>
	);
}

// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------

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
	emptyText: { alignItems: "center", gap: 8 },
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
		backgroundColor: colors.surface,
	},
	rowPressed: {
		opacity: 0.7,
	},
});
