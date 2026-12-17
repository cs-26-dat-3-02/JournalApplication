// The Tidligere noteringer tab: the list of notes, newest first, next to the
// chosen note shown with NoteDetail. Without a choice the newest note is shown.
//
// Open: http://localhost:8081/ → the Tidligere noteringer tab.
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { colors, shadows, styles } from "../../../styles";
import { Text } from "../../components/Text";
import { t } from "../../i18n";
import type { Id } from "../../types/common";
import type { Foot } from "../../types/foot";
import type { JournalNote, SavedJournalNote } from "../../types/journal";
import { formatDate, fullName } from "../../utils/format";
import NoteDetail from "./NoteDetail";

interface Props {
	notes: JournalNote[];
	feet: Foot[];
	selectedId: Id | null;
	onSelect: (noteId: Id) => void;
	onOpenFinding: (findingId: Id, fromNoteId: Id) => void;
	onCorrected: () => void;
}

/**
 * Tells whether a note belongs in the history. A draft that was never saved is
 * only a consultation that was started and left, so it is not shown.
 *
 * @param note - The note to check.
 * @returns `true` if the note is approved or its draft has been saved.
 */
function isSaved(note: JournalNote): note is SavedJournalNote {
	return note.lastSaved !== null;
}

/**
 * @param note - The note in the list.
 * @returns The state shown in the list, e.g. `Godkendt · rettet`.
 */
function status(note: JournalNote): string {
	if (note.state === "draft") return t("noteState.draft");
	return t(
		note.corrections.length > 0 ? "noteState.corrected" : "noteState.approved",
	);
}

/**
 * The notes tab: the list of notes next to the selected one. Without a
 * selection the first note in `notes` is shown. Drafts that were never saved
 * are left out.
 */
export default function NoteHistoryView({
	notes,
	feet,
	selectedId,
	onSelect,
	onOpenFinding,
	onCorrected,
}: Props) {
	const { width } = useWindowDimensions();
	const saved = notes.filter(isSaved);
	const selected = saved.find((n) => n.id === selectedId) ?? saved[0];

	if (!selected) {
		return (
			<View style={styles.empty}>
				<Text style={styles.emptyText}>{t("history.empty")}</Text>
			</View>
		);
	}

	return (
		<View style={[css.layout, width < 900 && css.stacked]}>
			<View style={[css.list, width < 900 && css.listStacked]}>
				<Text style={styles.label}>
					{t("history.heading", { count: saved.length })}
				</Text>
				{saved.map((n) => {
					const on = n.id === selected.id;
					return (
						<Pressable
							key={n.id}
							onPress={() => onSelect(n.id)}
							accessibilityRole="button"
							accessibilityState={{ selected: on }}
							style={({ pressed }) => [css.item, (on || pressed) && css.itemOn]}
						>
							<Text style={css.date}>{formatDate(n.createdDate)}</Text>
							<Text style={[styles.small, styles.muted]}>
								{t(`noteTitle.${n.title}`)} · {fullName(n.author)}
							</Text>
							<Text style={[styles.xs, styles.muted]}>{status(n)}</Text>
						</Pressable>
					);
				})}
			</View>
			<NoteDetail
				key={selected.id}
				note={selected}
				feet={feet}
				onOpenFinding={(findingId) => onOpenFinding(findingId, selected.id)}
				onCorrected={onCorrected}
			/>
		</View>
	);
}

const css = StyleSheet.create({
	layout: {
		flexDirection: "row",
		alignItems: "flex-start",
		gap: 24,
	},
	stacked: {
		flexDirection: "column",
		alignItems: "stretch",
	},
	list: {
		width: 280,
		gap: 8,
	},
	listStacked: {
		width: "100%",
	},
	item: {
		gap: 2,
		paddingVertical: 14,
		paddingHorizontal: 16,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 12,
		backgroundColor: colors.surface,
	},
	itemOn: {
		borderColor: colors.accent,
		boxShadow: shadows.current,
	},
	date: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.textStrong,
	},
});
