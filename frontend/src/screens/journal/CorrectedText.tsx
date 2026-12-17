// How a corrected journal text is shown: CorrectedText highlights the part the
// latest correction changed, and CorrectionHistory lists the earlier texts
// with who corrected them and when. Used in the combined journal and in a note.
//
// Open: http://localhost:8081/ → Tidligere noteringer → 09.10.2026 → Ret tekst,
// change a field and save. The field then shows Rettet and "vis tidligere tekst".
import { useState } from "react";
import { Pressable, StyleSheet, type TextStyle, View } from "react-native";
import { colors, styles } from "../../../styles";
import { Text } from "../../components/Text";
import { t } from "../../i18n";
import type { JournalField } from "../../types/common";
import type { Correction, JournalNote } from "../../types/journal";
import { formatDateTime, fullName } from "../../utils/format";
import { splitChanged } from "../../utils/textDiff";

/**
 * @param note - The note whose corrections are picked.
 * @param field - The field to pick corrections for.
 * @returns The corrections of `field`, oldest first.
 */
export function fieldCorrections(
	note: JournalNote,
	field: JournalField,
): Correction[] {
	return note.corrections
		.filter((c) => c.field === field)
		.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

interface TextProps {
	note: JournalNote;
	field: JournalField;
	style?: TextStyle;
}

/** Journal text with the part changed by the latest correction highlighted. */
export function CorrectedText({ note, field, style }: TextProps) {
	const current = note[field];
	const latest = fieldCorrections(note, field).at(-1);
	if (!latest) return <Text style={style}>{current}</Text>;
	const parts = splitChanged(latest.previousText, current);
	return (
		<Text style={style}>
			{parts.before}
			{parts.changed !== "" && <Text style={css.mark}>{parts.changed}</Text>}
			{parts.after}
		</Text>
	);
}

interface HistoryProps {
	note: JournalNote;
	field: JournalField;
}

/** Collapsible list of the texts a field had before each correction. */
export function CorrectionHistory({ note, field }: HistoryProps) {
	const [open, setOpen] = useState(false);
	const list = fieldCorrections(note, field);
	const latest = list.at(-1);
	if (!latest) return null;
	return (
		<View style={css.box}>
			<Pressable
				onPress={() => setOpen(!open)}
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
			>
				<Text style={css.summary}>
					{open ? "▾" : "▸"}{" "}
					{t(open ? "correction.summary.open" : "correction.summary.closed", {
						date: formatDateTime(latest.timestamp),
						name: fullName(latest.madeBy),
					})}
				</Text>
			</Pressable>
			{open &&
				list
					.map((c, i) => (
						<View key={c.id} style={css.version}>
							<Text style={[styles.small, styles.muted]}>
								{i === 0
									? t("correction.original", {
											date: note.approvedDate
												? formatDateTime(note.approvedDate)
												: "",
											name: fullName(note.author),
										})
									: t("correction.after", {
											date: formatDateTime(list[i - 1].timestamp),
											name: fullName(list[i - 1].madeBy),
										})}
							</Text>
							<Text style={[styles.text, css.old]}>{c.previousText}</Text>
						</View>
					))
					.reverse()}
		</View>
	);
}

const css = StyleSheet.create({
	mark: {
		backgroundColor: colors.surfaceWarning,
		borderBottomWidth: 2,
		borderBottomColor: colors.borderWarning,
	},
	box: {
		marginTop: 12,
		paddingVertical: 12,
		paddingHorizontal: 14,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 12,
		backgroundColor: colors.background,
	},
	summary: {
		fontSize: 14,
		fontWeight: "700",
		color: colors.textWarning,
	},
	version: {
		gap: 4,
		marginTop: 12,
	},
	old: {
		color: colors.textMuted,
	},
});
