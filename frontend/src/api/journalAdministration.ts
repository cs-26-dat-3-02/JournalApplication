import type { Id, ImageFile, JournalField, View } from "../types/common";
import type { OverviewImage } from "../types/foot";
import type { Correction, JournalNote, JournalPeriod } from "../types/journal";
import { get, post, patch, postForm } from "./http";
import { Platform } from "react-native";

export async function createJournalNote(patientId: Id): Promise<JournalNote> {
	return post<JournalNote>(`/patients/${patientId}/journal-notes`, null);
	}

export async function editDraftText(
	noteId: Id,
	field: JournalField,
	text: string,
): Promise<void> {
	return patch<void>(`/journal-notes/${noteId}/text`, {field, text
});
}

export async function uploadPrimaryImage(
	noteId: Id,
	footId: Id,
	view: View,
	file: ImageFile | null,
): Promise<OverviewImage> {
	const form = new FormData();

	if(file != null) {
		if(Platform.OS === "web") {
			const response = await fetch(file.uri);
			const blob = await response.blob();

			form.append("file",blob, file.name);
		} else {
			form.append("file", file as unknown as Blob);
		}
	} else {
		form.append("useDrawing", "true");
	}
	return postForm<OverviewImage>(
	`/journal-notes/${noteId}/images/${footId}/${view}`,
	form,
);
}
export async function composeJournalText(noteId: Id): Promise<JournalNote> {
	// TODO: #25 (annotering step3+4+5)
	throw new Error("Not implemented");
}

export async function approveJournalNote(noteId: Id): Promise<void> {
	// TODO: #25 (annotering step3+4+5)
	throw new Error("Not implemented");
}

export async function discardDraft(noteId: Id): Promise<void> {
	// TODO: #25 (annotering step3+4+5)
	throw new Error("Not implemented");
}

/**
 * Replaces the text of `field` in an approved note. The backend keeps the
 * previous text as a `Correction`.
 *
 * @param noteId - The approved note to correct.
 * @param field - The field whose text is replaced.
 * @param text - The new text of the whole field, not only the changed part.
 * @returns Nothing; the backend answers 204.
 * @throws ApiError with status 409 if the note is a draft.
 */
export async function correctJournalNote(
	noteId: Id,
	field: JournalField,
	text: string,
): Promise<void> {
	await post<void>(`/journal-notes/${noteId}/corrections`, { field, text });
}

/**
 * Fetches the patient's journal.
 *
 * @param patientId - The patient whose notes are fetched.
 * @returns All notes of the patient, newest first, drafts included.
 */
export function getJournalHistory(patientId: Id): Promise<JournalNote[]> {
	return get(`/patients/${patientId}/journal-notes`);
}

/**
 * Fetches the notes for the combined journal.
 *
 * @param patientId - The patient whose notes are fetched.
 * @param field - Only notes with text in this field are included.
 * @param period - How far back the notes reach.
 * @returns The approved notes with text in `field` within `period`, oldest
 * first.
 */
export function getCombinedJournal(
	patientId: Id,
	field: JournalField,
	period: JournalPeriod,
): Promise<JournalNote[]> {
	return get(
		`/patients/${patientId}/combined-journal?field=${field}&period=${period}`,
	);
}

/**
 * Fetches the corrections of a note.
 *
 * @param noteId - The note whose corrections are fetched.
 * @returns Every correction of the note, oldest first.
 */
export function getJournalNoteCorrections(noteId: Id): Promise<Correction[]> {
	return get(`/journal-notes/${noteId}/corrections`);
}
