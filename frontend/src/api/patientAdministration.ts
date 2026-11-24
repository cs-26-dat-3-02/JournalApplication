import type { FileReference, Id, ImageFile, Language } from "../types/common";
import type {
	HealthEntry,
	Patient,
	PatientData,
	PatientFilter,
	PatientOverview,
} from "../types/organisation";
import { get } from "./http";

export type ExportContent =
	| "masterAndHealthData"
	| "journalNotes"
	| "imagesAndFindings"
	| "consent";
export type ExportFormat = "pdf" | "zip";

export async function createPatient(
	clinicId: Id,
	name: string,
	phone: string,
	description: string,
): Promise<Patient> {
	throw new Error("Not implemented");
}

export async function registerConsent(
	patientId: Id,
	signature: ImageFile,
	language: Language,
	data: PatientData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function updateMasterData(
	patientId: Id,
	data: PatientData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function updatePatientHealthData(
	patientId: Id,
	entries: HealthEntry[],
): Promise<void> {
	throw new Error("Not implemented");
}

export async function searchPatient(
	clinicId: Id,
	query: string,
	filter: PatientFilter,
): Promise<Patient[]> {
	throw new Error("Not implemented");
}

export async function getPatientOverview(
	patientId: Id,
): Promise<PatientOverview> {
	return get<PatientOverview>(`/patients/${patientId}/overview`);
}

export async function exportPersonalData(
	patientId: Id,
	contents: ExportContent[],
	format: ExportFormat,
): Promise<FileReference> {
	throw new Error("Not implemented");
}

export async function withdrawConsent(patientId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function deletePatient(
	patientId: Id,
	requestedByPatient: boolean,
): Promise<void> {
	throw new Error("Not implemented");
}
