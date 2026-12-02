import type { FileReference, Id, ImageFile, Language } from "../types/common";
import type {
	HealthEntry,
	HealthEntryInput,
	Patient,
	PatientData,
	PatientFilter,
	PatientOverview,
} from "../types/organisation";
import { get, post } from "./http";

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

	return post("/patient", {clinicId, name, phone, description});
}

export async function registerConsent(
	patientId: Id,
	signature: ImageFile,
	language: Language,
	data: PatientData,
): Promise<void> {

	return post(`/patients/${patientId}/consentRegistration`, {patientId, signature, language, data});
}

export async function updateMasterData(
	patientId: Id,
	data: PatientData,
): Promise<void> {

	return post(`/patients/${patientId}/master`, {patientId, data});
}

export async function updatePatientHealthData(
	patientId: Id,
	entries: HealthEntryInput[],
): Promise<void> {

	return post(`/patients/${patientId}/health`, {patientId, entries});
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
	return get(`/patients/${patientId}/overview`);
}

export async function exportPersonalData(
	patientId: Id,
	contents: ExportContent[],
	format: ExportFormat,
): Promise<FileReference> {
	return post(`/patients/${patientId}/personalData`, {patientId, contents, format});
}

export async function withdrawConsent(patientId: Id): Promise<void> {
	return post(`/patients/${patientId}/consentWithdrawal`, {patientId});
}

export async function deletePatient(
	patientId: Id,
	requestedByPatient: boolean,
): Promise<void> {
	return post(`/patients/${patientId}/deletion`, {patientId, requestedByPatient});
}
