import type { FileReference, Id, Language } from "./common";
import type { Finding } from "./finding";
import type { Foot } from "./foot";
import type { Correction, JournalNote } from "./journal";

/** What patients and staff have in common. Dates are `YYYY-MM-DD` (ISO). */
export interface Person {
	id: Id;
	firstName: string;
	lastName: string;
	phone: string;
	email: string;
	address: string;
	dateOfBirth: string;
}

/** A patient is pending until their consent is registered. */
export type PatientState = "pending" | "active";

/** A patient of the clinic. Text fields are `""` when empty. */
export interface Patient extends Person {
	state: PatientState;
	createdDate: string;
	/** The description entered when the patient was created. */
	shortDescription: string;
	occupation: string;
	naturalRemedies: string;
	other: string;
	consentDate: string | null;
	consentSignature: FileReference | null;
	consentLanguage: Language | null;
	/**
	 * The date the retention period is counted from: the latest of the creation
	 * date and the dates of the patient's notes.
	 */
	lastActivity: string;
	/** When the health entries, natural remedies or other last changed, or `null` if never. */
	healthUpdatedDate: string | null;
	healthEntries: HealthEntry[];
	feet: Foot[];
}

export type EmploymentState = "employed" | "former";

/** A foot care practitioner (FCP) employed at a clinic. */
export interface FootCarePractitioner extends Person {
	employmentState: EmploymentState;
	employmentStart: string; // date (ISO)
	employmentEnd: string | null;
	account: UserAccount;
}

/** A practitioner as shown on notes and corrections: only who they are. */
export type Author = Pick<
	FootCarePractitioner,
	"id" | "firstName" | "lastName"
>;

/** Staff at the company running the system, not at a clinic. */
export interface SystemAdministrator extends Person {
	organisation: string;
	account: UserAccount;
}

/** A clinic is set up before it is taken into use. */
export type ClinicState = "setup" | "active" | "deactivated";
/** Years a patient's data is kept after their last activity. */
export type RetentionPeriod = 5 | 7 | 10;

/** One row in the system administrator's list of clinics. */
export interface ClinicListItem {
	id: Id;
	name: string;
	address: string;
	phone: string | null;
	adminName: string | null;
	userCount: number;
	retentionPeriod: RetentionPeriod;
	state: ClinicState;
}

/** What the "Opret klinik" dialog sends. */
export interface CreateClinicRequest {
	name: string;
	address: string;
	phone: string | null;
	retentionPeriod: RetentionPeriod;
	adminFirstName: string;
	adminLastName: string;
	adminEmail: string;
	adminPassword: string;
}

/** What the "Rediger klinik" dialog sends. */
export interface UpdateClinicRequest {
	name: string;
	address: string;
	phone: string | null;
	retentionPeriod: RetentionPeriod;
}

/** A foot care clinic using the system. */
export interface Clinic {
	id: Id;
	name: string;
	address: string;
	phone: string;
	logo: FileReference | null;
	retentionPeriod: RetentionPeriod;
	state: ClinicState;
}

export type Role = "fcp" | "clinicAdmin" | "systemAdmin";
export type AccountState = "invited" | "active" | "deactivated";
export type TextSize = "normal" | "large" | "extraLarge";

/** The login of a person, with their settings. */
export interface UserAccount {
	id: Id;
	email: string;
	role: Role;
	state: AccountState;
	language: Language;
	textSize: TextSize;
	lockAfterMinutes: number;
}

export interface UserData {
	email: string;
	role: Role;
	address: string;
	firstName?: string;
	lastName?: string;
	clinicId?: Id | null;
}

export type HealthCategory = "allergy" | "diagnosis" | "medication";

/** One allergy, diagnosis or medication of a patient. */
export interface HealthEntry {
	id: Id;
	category: HealthCategory;
	name: string;
	/** `""` when empty. */
	description: string;
	/** Shown in the patient bar, so it is seen before every consultation. */
	important: boolean;
}

export type HealthEntryInput = Omit<HealthEntry, "id"> & { id?: Id };

export type LogAction = "created" | "updated" | "consentGiven" | "exported";

/** A change to a patient's data, kept so it can be documented who did what. */
export interface LogEntry {
	id: Id;
	timestamp: string;
	action: LogAction;
	description: string;
	madeBy: UserAccount;
}

/** The editable fields of a person, sent when creating or updating one. */
export interface PersonData {
	firstName: string;
	lastName: string;
	phone: string | null;
	email: string;
	address: string | null;
	dateOfBirth: string | null;
}

/** The editable master data of a patient. */
export interface PatientData {
	person: PersonData;
	occupation: string;
	naturalRemedies: string;
	other: string;
}

/** The editable fields of a clinic. */
export interface ClinicData {
	name: string;
	address: string;
	phone: string;
	logo: FileReference | null;
}

/** Basic data on a Clinic */
export interface ClinicOverview {
	name: string;
	address: string;
	phone: string;
	retentionPeriod: RetentionPeriod;
}

/** A user's own settings. */
export interface Preferences {
	language: Language;
	textSize: TextSize;
	lockAfterMinutes: number;
}

/** Which patients a search returns. */
export type PatientFilter = "all" | "withActiveFindings";

/** Everything the journal screen shows about a patient, fetched in one call. */
export interface PatientOverview {
	patient: Patient;
	consentWording: string | null;
	/** The patient's health entries marked important. */
	importantEntries: HealthEntry[];
	activeFindings: Finding[];
	/** Every note, newest first, drafts included. */
	journalHistory: JournalNote[];
}

/** What a practitioner has worked on lately, for their profile page. */
export interface Activity {
	drafts: JournalNote[];
	recentNotes: JournalNote[];
	corrections: Correction[];
}
