import type { FileReference, Id, Language } from "./common";
import type { Finding } from "./finding";
import type { Foot } from "./foot";
import type { Correction, JournalNote } from "./journal";

export interface Person {
	id: Id;
	firstName: string;
	lastName: string;
	phone: string;
	email: string;
	address: string;
	dateOfBirth: string;
}

export type PatientState = "pending" | "active";

export interface Patient extends Person {
	state: PatientState;
	createdDate: string;
	shortDescription: string;
	occupation: string;
	naturalRemedies: string;
	other: string;
	consentDate: string | null;
	consentSignature: FileReference | null;
	consentLanguage: Language | null;
	lastActivity: string;
	healthEntries: HealthEntry[];
	feet: Foot[];
}

export type EmploymentState = "employed" | "former";

export interface FootCarePractitioner extends Person {
	employmentState: EmploymentState;
	employmentStart: string;
	employmentEnd: string | null;
	account: UserAccount;
}

export interface SystemAdministrator extends Person {
	organisation: string;
	account: UserAccount;
}

export type ClinicState = "setup" | "active" | "deactivated";
export type RetentionPeriod = 5 | 7 | 10;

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
	orgAddress: string;
}

export type HealthCategory = "allergy" | "diagnosis" | "medication";

export interface HealthEntry {
	id: Id;
	category: HealthCategory;
	name: string;
	description: string;
	important: boolean;
}

export type LogAction = "created" | "updated" | "consentGiven" | "exported";

export interface LogEntry {
	id: Id;
	timestamp: string;
	action: LogAction;
	description: string;
	madeBy: UserAccount;
}

export interface PersonData {
	firstName: string;
	lastName: string;
	phone: string;
	email: string;
	address: string;
	dateOfBirth: string;
}

export interface PatientData {
	person: PersonData;
	occupation: string;
	naturalRemedies: string;
	other: string;
}

export interface ClinicData {
	name: string;
	address: string;
	phone: string;
	logo: FileReference | null;
}

export interface Preferences {
	language: Language;
	textSize: TextSize;
	lockAfterMinutes: number;
}

export type PatientFilter = "all" | "withActiveFindings";

export interface PatientOverview {
	patient: Patient;
	importantEntries: HealthEntry[];
	activeFindings: Finding[];
	journalHistory: JournalNote[];
}

export interface Activity {
	drafts: JournalNote[];
	recentNotes: JournalNote[];
	corrections: Correction[];
}
