// The patient's journal: the patient bar, and two tabs, Samlet journal and
// Tidligere noteringer. It fetches the patient and the notes, and reloads them
// and shows a confirmation after a correction. The app's start screen, for the
// seeded patient until patient search exists.
//
// Open: http://localhost:8081/ (npm run web). There are no URLs per screen
// until a navigation library is added; App.tsx switches screens in state.
import { useCallback, useEffect, useState } from "react";
import {
	ActivityIndicator,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { getJournalHistory } from "../../api/journalAdministration";
import { getPatientOverview } from "../../api/patientAdministration";
import PatientBar from "../../components/PatientBar";
import Seg from "../../components/Seg";
import StatusMessage from "../../components/StatusMessage";
import { t } from "../../i18n";
import type { Id } from "../../types/common";
import type { JournalNote } from "../../types/journal";
import type { PatientOverview } from "../../types/organisation";
import CombinedJournalView from "./CombinedJournalView";
import NoteHistoryView from "./NoteHistoryView";

/** The two tabs of the journal screen. */
export type JournalMode = "combined" | "notes";

interface Props {
	patientId: Id;
	initialMode?: JournalMode;
	/** Note to show in the notes tab, e.g. when coming back from a finding. */
	initialNoteId?: Id | null;
	onOpenFinding: (findingId: Id, fromNoteId: Id) => void;
}

const modes: JournalMode[] = ["combined", "notes"];

/** The patient's journal, either as combined text per field or note by note. */
export default function JournalScreen({
	patientId,
	initialMode = "combined",
	initialNoteId = null,
	onOpenFinding,
}: Props) {
	const [mode, setMode] = useState<JournalMode>(initialMode);
	const [noteId, setNoteId] = useState<Id | null>(initialNoteId);
	const [overview, setOverview] = useState<PatientOverview | null>(null);
	const [notes, setNotes] = useState<JournalNote[] | null>(null);
	const [error, setError] = useState(false);
	const [saved, setSaved] = useState(false);

	/** Loads the overview and the notes. */
	const load = useCallback(async () => {
		try {
			const [o, n] = await Promise.all([
				getPatientOverview(patientId),
				getJournalHistory(patientId),
			]);
			setOverview(o);
			setNotes(n);
		} catch {
			setError(true);
		}
	}, [patientId]);

	useEffect(() => {
		load();
	}, [load]);

	/** Hides the "saved" message. */
	const hideSaved = useCallback(() => setSaved(false), []);

	/**
	 * Opens a note in the notes tab.
	 *
	 * @param id - The note.
	 */
	function openNote(id: Id) {
		setNoteId(id);
		setMode("notes");
	}

	/** Reloads the notes and shows the "saved" message. */
	async function corrected() {
		await load();
		setSaved(true);
	}

	if (error) {
		return (
			<View style={[styles.screen, styles.page]}>
				<Text style={[styles.text, styles.muted]}>
					{t("journal.loadError")}
				</Text>
			</View>
		);
	}

	if (overview === null || notes === null) {
		return (
			<View style={[styles.screen, styles.page]}>
				<ActivityIndicator color={colors.accent} />
			</View>
		);
	}

	return (
		<View style={styles.screen}>
			<ScrollView>
				<View style={styles.page}>
					<PatientBar overview={overview} />
					<View style={[styles.row, css.modes]}>
						<Seg
							options={modes}
							label={(m) => t(`journalMode.${m}`)}
							value={mode}
							onChange={setMode}
						/>
						<Text style={[styles.small, styles.muted]}>
							{t(`journalModeHint.${mode}`)}
						</Text>
					</View>
					{mode === "combined" ? (
						<CombinedJournalView patientId={patientId} onOpenNote={openNote} />
					) : (
						<NoteHistoryView
							notes={notes}
							feet={overview.patient.feet}
							selectedId={noteId}
							onSelect={setNoteId}
							onOpenFinding={onOpenFinding}
							onCorrected={corrected}
						/>
					)}
				</View>
			</ScrollView>
			{saved && (
				<StatusMessage
					title={t("correction.savedTitle")}
					text={t("correction.savedText")}
					onHide={hideSaved}
				/>
			)}
		</View>
	);
}

const css = StyleSheet.create({
	modes: {
		marginBottom: 20,
	},
});
