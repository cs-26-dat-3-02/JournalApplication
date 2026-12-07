import type { Id, ImageFile, Language } from "../types/common";
import type {
	HealthEntry,
	HealthEntryInput,
	Patient,
	PatientData,
	PatientFilter,
	PatientOverview,
} from "../types/organisation";
import { get, post, postForBlob, postForm } from "./http";

/** What a data export can contain, chosen when the patient asks for their data. */
export type ExportContent =
	| "masterAndHealthData"
	| "journalNotes"
	| "imagesAndFindings"
	| "consent";
export type ExportFormat = "pdf" | "zip";

/**
 * Creates a patient without consent; the rest of the data comes with the
 * consent.
 *
 * @returns The new patient, with its id.
 */
export async function createPatient(
	clinicId: Id,
	firstName: string,
	lastName: string,
	phone: string,
	description: string,
): Promise<Patient> {
	return post(`/clinics/${clinicId}/patients`, { firstName, lastName, phone, description });
}

/**
 * Registers the patient's consent and the master data filled in with it.
 *
 * @param signature - The signature drawn on the tablet, as a PNG or JPEG.
 */
export async function registerConsent(
	patientId: Id,
	signature: ImageFile,
	language: Language,
	data: PatientData,
): Promise<void> {
	return postForm(`/patients/${patientId}/consentRegistration`, {
		signature,
		consent: JSON.stringify({ language, data }),
	});
}

export async function updateMasterData(
	patientId: Id,
	data: PatientData,
): Promise<void> {

	return post(`/patients/${patientId}/master`, {data});
}

export async function updatePatientHealthData(
	patientId: Id,
	entries: HealthEntryInput[],
): Promise<void> {

	return post(`/patients/${patientId}/health`, entries);
}

export async function searchPatient(
	clinicId: Id,
	query: string,
	filter: PatientFilter,
): Promise<Patient[]> {
	// TODO: #23 (overview)
	throw new Error("Not implemented");
}

/**
 * Fetches everything the journal screen shows about the patient in one call.
 *
 * @param patientId - The patient to fetch.
 * @returns The patient, the important health entries, the active findings and
 * every note.
 */
export function getPatientOverview(patientId: Id): Promise<PatientOverview> {
	return get(`/patients/${patientId}/overview`);
}

/**
 * Builds the export a patient asked for.
 *
 * @param contents - The parts to include; at least one.
 * @returns The PDF or ZIP. Save it with `saveFile`.
 */
export async function exportPersonalData(
	patientId: Id,
	contents: ExportContent[],
	format: ExportFormat,
): Promise<Blob> {
	return postForBlob(`/patients/${patientId}/personalData`, { contents, format });
}

/** Deletes the patient permanently, with the journal, findings and images. */
export async function withdrawConsent(patientId: Id): Promise<void> {
	return post(`/patients/${patientId}/consentWithdrawal`, {});
}

export async function deletePatient(
	patientId: Id,
	requestedByPatient: boolean,
): Promise<void> {
	return post(`/patients/${patientId}/deletion?rBP=${requestedByPatient}`, {});
}
