import type { Id, JournalField } from "./common";
import type { FindingRegistration } from "./finding";
import type { OverviewImage } from "./foot";
import type { Author } from "./organisation";

export type JournalNoteState = "draft" | "approved";
/**
 * Heading of a note, computed by the backend: the patient's oldest note is the
 * first consultation, the rest are follow-ups.
 */
export type JournalNoteTitle = "firstConsultation" | "followUp";
export type JournalPeriod = "all" | "lastThreeMonths" | "lastYear";

export interface JournalNote {
	id: Id;
	state: JournalNoteState;
	title: JournalNoteTitle;
	createdDate: string;
	approvedDate: string | null;
	/**
	 * When the draft was last saved. For a note approved without being saved as
	 * a draft first, the approval time. `null` for a draft that was never saved.
	 */
	lastSaved: string | null;
	subjective: string;
	objective: string;
	treatmentPlan: string;
	author: Author;
	overviewImages: OverviewImage[];
	registrations: FindingRegistration[];
	/** Oldest first. */
	corrections: Correction[];
}

/** A note that has been saved at least once, so it has a time to show. */
export type SavedJournalNote = JournalNote & { lastSaved: string };

export interface Correction {
	id: Id;
	timestamp: string;
	field: JournalField;
	/**
	 * The text before this correction. The text after it is the next
	 * correction's `previousText`, or the note's current text.
	 */
	previousText: string;
	madeBy: Author;
}
