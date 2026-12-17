// One note in full: its overview images with the findings marked, the findings
// registered in it, and the three texts with their corrections. An approved
// note can be corrected here with Ret tekst; a draft cannot.
//
// Open: http://localhost:8081/ → Tidligere noteringer → a note in the list.
// In the seed, 09.10.2026 has findings, close-ups and room for a correction.
import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { colors, styles } from "../../../styles";
import { correctJournalNote } from "../../api/journalAdministration";
import Chip from "../../components/Chip";
import FootImage from "../../components/FootImage";
import Icon from "../../components/Icon";
import { Text, TextInput } from "../../components/Text";
import { t } from "../../i18n";
import type { Id, JournalField } from "../../types/common";
import type { Foot } from "../../types/foot";
import type { JournalNote, SavedJournalNote } from "../../types/journal";
import {
	formatDate,
	formatDateTime,
	fullName,
	journalFields,
} from "../../utils/format";
import {
	CorrectedText,
	CorrectionHistory,
	fieldCorrections,
} from "./CorrectedText";
import FindingRow from "./FindingRow";

type Texts = Record<JournalField, string>;

interface Props {
	note: SavedJournalNote;
	feet: Foot[];
	onOpenFinding: (findingId: Id) => void;
	/** Called after a correction is saved, so the parent can reload the notes. */
	onCorrected: () => void;
}

/**
 * @param note - The note to edit.
 * @returns The note's three texts, the starting point when editing.
 */
function textsOf(note: JournalNote): Texts {
	return {
		subjective: note.subjective,
		objective: note.objective,
		treatmentPlan: note.treatmentPlan,
	};
}

/**
 * One note with its overview images, findings and texts. An approved note can
 * be corrected here; each changed field is saved as its own correction.
 */
export default function NoteDetail({
	note,
	feet,
	onOpenFinding,
	onCorrected,
}: Props) {
	const { width } = useWindowDimensions();
	const [texts, setTexts] = useState<Texts | null>(null);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const approved = note.state === "approved";
	const changed = journalFields.filter(
		(f) => texts !== null && texts[f] !== note[f],
	);

	/** Saves each changed field as a correction and leaves edit mode. */
	async function save() {
		if (texts === null) return;
		setSaving(true);
		setError(null);
		try {
			for (const f of changed) {
				await correctJournalNote(note.id, f, texts[f]);
			}
			setTexts(null);
			onCorrected();
		} catch {
			setError(t("note.saveError"));
		} finally {
			setSaving(false);
		}
	}

	/** Leaves edit mode without saving. */
	function cancel() {
		setTexts(null);
		setError(null);
	}

	return (
		<View style={[styles.card, css.card]}>
			<View style={[styles.cardHead, css.head]}>
				<View style={css.title}>
					<Text style={[styles.h2, css.h2]}>
						{formatDate(note.createdDate)} · {t(`noteTitle.${note.title}`)}
					</Text>
					<Text style={[styles.small, styles.muted]}>
						{approved && note.approvedDate
							? t("note.byApproved", {
									name: fullName(note.author),
									date: formatDateTime(note.approvedDate),
								})
							: t("note.bySaved", {
									name: fullName(note.author),
									date: formatDateTime(note.lastSaved),
								})}
					</Text>
				</View>
				<View style={styles.row}>
					{approved ? (
						<Chip label={t("noteState.approved")} tone="approved" />
					) : (
						<Chip label={t("noteState.draft")} tone="draft" />
					)}
					{approved && texts === null && (
						<Pressable
							onPress={() => setTexts(textsOf(note))}
							accessibilityRole="button"
							style={({ pressed }) => [
								styles.btn,
								styles.btnSecondary,
								styles.btnSm,
								pressed && styles.btnSecondaryPressed,
							]}
						>
							<Icon name="edit" size={16} />
							<Text
								style={[
									styles.btnText,
									styles.btnSecondaryText,
									styles.btnSmText,
								]}
							>
								{t("note.edit")}
							</Text>
						</Pressable>
					)}
				</View>
			</View>

			{texts === null ? (
				<View style={styles.cardBody}>
					<View style={[css.media, width < 900 && css.mediaStacked]}>
						<View style={css.mediaCol}>
							<Text style={[styles.label, css.colLabel]}>
								{t("note.images")}
							</Text>
							<View style={css.figures}>
								{note.overviewImages.map((img) => {
									const side =
										feet.find((f) => f.id === img.footId)?.side ?? "right";
									return (
										<View key={img.id} style={css.figure}>
											<FootImage
												side={side}
												view={img.view}
												photo={img.photo}
												width={150}
												markers={note.registrations
													.filter((r) => r.overviewImageId === img.id)
													.map((r) => ({
														key: String(r.id),
														position: r.position,
														icon: r.finding.symbolType.icon,
														resolved: r.type === "resolved",
													}))}
											/>
											<Text style={[styles.xs, styles.muted]}>
												{t(`side.${side}`)} · {t(`view.${img.view}`)}
											</Text>
										</View>
									);
								})}
							</View>
						</View>
						<View style={css.mediaCol}>
							<Text style={[styles.label, css.colLabel]}>
								{t("note.findings")}
							</Text>
							<View style={css.findings}>
								{note.registrations.map((r) => (
									<FindingRow
										key={r.id}
										registration={r}
										onPress={() => onOpenFinding(r.finding.id)}
									/>
								))}
							</View>
						</View>
					</View>

					{journalFields.map((f) => (
						<View key={f} style={css.soap}>
							<View style={styles.row}>
								<Text style={[styles.h3, css.h3]}>
									{t(`journalField.${f}`)}
								</Text>
								{fieldCorrections(note, f).length > 0 && (
									<Chip label={t("note.corrected")} tone="draft" />
								)}
							</View>
							<CorrectedText note={note} field={f} style={styles.text} />
							<CorrectionHistory note={note} field={f} />
						</View>
					))}
				</View>
			) : (
				<View style={[styles.cardBody, styles.stack]}>
					<View style={[styles.notice, styles.noticeWarn]}>
						<Icon name="alert" size={20} color={colors.textWarning} />
						<Text style={styles.noticeText}>
							<Text style={styles.noticeStrong}>{t("note.lockedTitle")} </Text>
							{t("note.lockedText")}
						</Text>
					</View>
					{journalFields.map((f) => (
						<View key={f} style={styles.field}>
							<Text style={styles.fieldLabel}>{t(`journalField.${f}`)}</Text>
							<TextInput
								value={texts[f]}
								onChangeText={(t) => setTexts({ ...texts, [f]: t })}
								multiline
								accessibilityLabel={t(`journalField.${f}`)}
								style={[styles.input, styles.textarea]}
							/>
						</View>
					))}
					{error && (
						<Text style={[styles.small, css.error]} accessibilityRole="alert">
							{error}
						</Text>
					)}
					<View style={css.actions}>
						<Pressable
							onPress={cancel}
							accessibilityRole="button"
							disabled={saving}
							style={({ pressed }) => [
								styles.btn,
								styles.btnGhost,
								pressed && styles.btnGhostPressed,
							]}
						>
							<Text style={[styles.btnText, styles.btnGhostText]}>
								{t("note.cancel")}
							</Text>
						</Pressable>
						<Text style={styles.actionbarHint}>{t("note.saveHint")}</Text>
						<View style={styles.spacer} />
						<Pressable
							onPress={save}
							accessibilityRole="button"
							disabled={saving || changed.length === 0}
							style={({ pressed }) => [
								styles.btn,
								styles.btnPrimary,
								styles.btnLg,
								pressed && styles.btnPrimaryPressed,
								(saving || changed.length === 0) && styles.btnDisabled,
							]}
						>
							<Icon name="check" size={18} color={colors.textInverse} />
							<Text
								style={[
									styles.btnText,
									styles.btnPrimaryText,
									styles.btnLgText,
								]}
							>
								{t(saving ? "note.saving" : "note.save")}
							</Text>
						</Pressable>
					</View>
				</View>
			)}
		</View>
	);
}

const css = StyleSheet.create({
	card: {
		flex: 1,
		minWidth: 0,
	},
	head: {
		flexWrap: "wrap",
		alignItems: "flex-start",
	},
	title: {
		flexShrink: 1,
		gap: 4,
	},
	h2: {
		fontSize: 20,
	},
	h3: {
		fontSize: 15,
	},
	media: {
		flexDirection: "row",
		gap: 24,
		marginBottom: 8,
	},
	mediaStacked: {
		flexDirection: "column",
	},
	mediaCol: {
		flex: 1,
	},
	colLabel: {
		marginBottom: 10,
	},
	figures: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 12,
	},
	figure: {
		gap: 6,
	},
	findings: {
		gap: 8,
	},
	soap: {
		gap: 8,
		marginTop: 18,
		paddingTop: 18,
		borderTopWidth: 1,
		borderTopColor: colors.border,
	},
	actions: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 12,
		paddingTop: 16,
		borderTopWidth: 1,
		borderTopColor: colors.border,
	},
	error: {
		color: colors.textAccent,
		fontWeight: "700",
	},
});
