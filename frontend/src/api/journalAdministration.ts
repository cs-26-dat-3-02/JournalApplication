import type { Id, ImageFile, JournalField, View } from "../types/common";
import type { OverviewImage } from "../types/foot";
import type { Correction, JournalNote, JournalPeriod } from "../types/journal";
import { post, patch } from "./http";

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
	throw new Error("Not implemented");
}

export async function composeJournalText(noteId: Id): Promise<JournalNote> {
	throw new Error("Not implemented");
}

export async function approveJournalNote(noteId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function discardDraft(noteId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function correctJournalNote(
	noteId: Id,
	field: JournalField,
	text: string,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function getJournalHistory(patientId: Id): Promise<JournalNote[]> {
	throw new Error("Not implemented");
}

export async function getCombinedJournal(
	patientId: Id,
	field: JournalField,
	period: JournalPeriod,
): Promise<JournalNote[]> {
	throw new Error("Not implemented");
}

export async function getJournalNoteCorrections(
	noteId: Id,
): Promise<Correction[]> {
	throw new Error("Not implemented");
}
