import type { Id, ImageFile, JournalField, View } from "../types/common";
import type { OverviewImage } from "../types/foot";
import type { Correction, JournalNote, JournalPeriod } from "../types/journal";
import { del, get, patch, post, postForm } from "./http";

/**
 * Starts a new draft note for the patient.
 *
 * @param patientId - The patient.
 * @returns The new draft.
 */
export async function createJournalNote(patientId: Id): Promise<JournalNote> {
	return post<JournalNote>(`/patients/${patientId}/journal-notes`, null);
}

/**
 * Saves the text of one field in a draft note.
 *
 * @param noteId - The draft note.
 * @param field - The field.
 * @param text - The whole text of the field.
 */
export async function editDraftText(
	noteId: Id,
	field: JournalField,
	text: string,
): Promise<void> {
	return patch<void>(`/journal-notes/${noteId}/text`, { field, text });
}

/**
 * Sets the overview image of one picture of a foot, either a photo or the
 * drawing of the foot.
 *
 * @param noteId - The draft note.
 * @param footId - The foot.
 * @param view - Which picture, e.g. the sole.
 * @param file - The photo, or `null` to use the drawing.
 * @returns The overview image.
 */
export async function uploadPrimaryImage(
	noteId: Id,
	footId: Id,
	view: View,
	file: ImageFile | null,
): Promise<OverviewImage> {
	return postForm<OverviewImage>(
		`/journal-notes/${noteId}/images/${footId}/${view}`,
		file != null ? { file } : { useDrawing: "true" },
	);
}
/**
 * Writes the findings' descriptions into the note's objective text and plan.
 *
 * @param noteId - The draft note.
 * @returns The note with the new text.
 */
export async function composeJournalText(noteId: Id): Promise<JournalNote> {
	return post<JournalNote>(`/journal-notes/${noteId}/compose`, null);
}

/**
 * Approves a draft note. After that it can only be changed with corrections.
 *
 * @param noteId - The draft note.
 */
export async function approveJournalNote(noteId: Id): Promise<void> {
	return post<void>(`/journal-notes/${noteId}/approve`, null);
}

/**
 * Deletes a draft note with its images and the findings that were new in it.
 *
 * @param noteId - The draft note.
 */
export async function discardDraft(noteId: Id): Promise<void> {
	return del(`/journal-notes/${noteId}`);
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
