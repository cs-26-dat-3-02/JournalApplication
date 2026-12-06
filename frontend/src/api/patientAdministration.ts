import type { FileReference, Id, ImageFile, Language } from "../types/common";
import type {
	HealthEntry,
	Patient,
	PatientData,
	PatientFilter,
	PatientOverview,
} from "../types/organisation";
import { appendImageFile, get, postForm } from "./http";

/** What a data export can contain, chosen when the patient asks for their data. */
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
	// TODO: #23 (overview)
	throw new Error("Not implemented");
}

export async function registerConsent(
	patientId: Id,
	signature: ImageFile,
	language: Language,
	data?: PatientData,
): Promise<void> {
	const form = new FormData();
	await appendImageFile(form, "signature", signature);
	form.append("language", language);
	if (data) {
		const json = JSON.stringify(data);
		if (typeof Blob !== "undefined") {
			form.append("data", new Blob([json], { type: "application/json" }));
		} else {
			form.append("data", json);
		}
	}
	await postForm<void>(`/patients/${patientId}/consent`, form);
}

export async function updateMasterData(
	patientId: Id,
	data: PatientData,
): Promise<void> {
	// TODO: #28 (patient-rediger.html)
	throw new Error("Not implemented");
}

export async function updatePatientHealthData(
	patientId: Id,
	entries: HealthEntry[],
): Promise<void> {
	// TODO: #28 (patient-rediger.html)
	throw new Error("Not implemented");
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

export async function exportPersonalData(
	patientId: Id,
	contents: ExportContent[],
	format: ExportFormat,
): Promise<FileReference> {
	// TODO: #28 (patient-rediger.html)
	throw new Error("Not implemented");
}

export async function withdrawConsent(patientId: Id): Promise<void> {
	// TODO: #28 (patient-rediger.html)
	throw new Error("Not implemented");
}

export async function deletePatient(
	patientId: Id,
	requestedByPatient: boolean,
): Promise<void> {
	// TODO: #28 (patient-rediger.html)
	throw new Error("Not implemented");
}
