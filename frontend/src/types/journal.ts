import type { Id, JournalField } from "./common";
import type { FindingRegistration } from "./finding";
import type { OverviewImage } from "./foot";
import type { FootCarePractitioner } from "./organisation";

export type JournalNoteState = "draft" | "approved";
export type JournalNoteTitle = "firstConsultation" | "followUp";
export type JournalPeriod = "all" | "lastThreeMonths" | "lastYear";

export interface JournalNote {
	id: Id;
	state: JournalNoteState;
	title: JournalNoteTitle;
	createdDate: string;
	approvedDate: string | null;
	lastSaved: string;
	subjective: string;
	objective: string;
	treatmentPlan: string;
	author: FootCarePractitioner;
	overviewImages: OverviewImage[];
	registrations: FindingRegistration[];
}

export interface Correction {
	id: Id;
	timestamp: string;
	field: JournalField;
	previousText: string;
	madeBy: FootCarePractitioner;
}
