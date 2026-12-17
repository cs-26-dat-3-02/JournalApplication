import type { Id, ImageFile, Language } from "../types/common";
import type {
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
 * Creates a patient from "Opret patient", before the patient has consented.
 *
 * @remarks
 * Only what may be stored without consent is sent. The master and health data
 * are sent later with `registerConsent`, which needs the id from the answer.
 *
 * @param clinicId - The clinic the patient is created in.
 * @param firstName - The first name, without surrounding spaces.
 * @param lastName - The last name, without surrounding spaces.
 * @param phone - The phone number the clinic contacts the patient on.
 * @param description - A short note on why the patient came; may be empty.
 * @returns The new patient, pending consent, with the id the backend gave it.
 * @throws ApiError with status 400 if a name or the phone is missing or
 * invalid, or 404 if the clinic does not exist.
 */
export async function createPatient(
	clinicId: Id,
	firstName: string,
	lastName: string,
	phone: string,
	description: string,
): Promise<Patient> {
	return post(`/clinics/${clinicId}/patients`, {
		firstName,
		lastName,
		phone,
		description,
	});
}

/**
 * Registers the patient's consent and saves the master data filled in with
 * it, so the patient becomes active.
 *
 * @remarks
 * Sent as `multipart/form-data` because the signature is a file. The language
 * and wording go along with the optional master data as JSON. A signature from an earlier
 * consent is replaced.
 *
 * @param patientId - The patient who consents.
 * @param signature - The signature drawn on the tablet, as a PNG or JPEG.
 * @param language - The language the consent was shown in. The data export
 * is written in it too.
 * @param wording - A copy of the consent text shown when the patient signed.
 * @param data - Optional master data from the consent form.
 * @returns Nothing; the backend answers 204.
 * @throws ApiError with status 400 if the signature is not a PNG or JPEG or
 * the consent payload is invalid, or 404 if the patient does not exist.
 */
export async function registerConsent(
	patientId: Id,
	signature: ImageFile,
	language: Language,
	wording: string,
	data?: PatientData,
): Promise<void> {
	return postForm(`/patients/${patientId}/consentRegistration`, {
		signature,
		consent: JSON.stringify({ language, wording, data }),
	});
}

/**
 * Saves the patient's master data.
 *
 * @param patientId - The patient.
 * @param data - The new master data.
 */
export async function updateMasterData(
	patientId: Id,
	data: PatientData,
): Promise<void> {
	return post(`/patients/${patientId}/master`, data);
}

/**
 * Saves the patient's health entries. Entries left out are deleted.
 *
 * @param patientId - The patient.
 * @param entries - All the patient's health entries; new ones have no `id`.
 */
export async function updatePatientHealthData(
	patientId: Id,
	entries: HealthEntryInput[],
): Promise<void> {
	return post(`/patients/${patientId}/health`, entries);
}

/**
 * Searches the clinic's patients.
 *
 * @param clinicId - The clinic.
 * @param query - The search text, e.g. a name.
 * @param filter - All patients, or only those with active findings.
 * @returns The patients that match.
 */
export async function searchPatient(
	clinicId: Id,
	query: string,
	filter: PatientFilter = "all",
): Promise<Patient[]> {
	const params = new URLSearchParams({ query, filter });
	return get(`/clinics/${clinicId}/patients?${params.toString()}`);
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
 * Builds the export of personal data the patient has asked for, as in
 * "Eksportér persondata".
 *
 * @remarks
 * The PDF is written in the language the patient consented in. The ZIP holds
 * the same PDF and the original images of the chosen parts. Nothing is kept
 * on the backend afterwards.
 *
 * @param patientId - The patient whose data is exported.
 * @param contents - The parts to include; at least one.
 * @param format - `pdf` for one document, `zip` for the PDF plus the images.
 * @returns The PDF or ZIP. Save it with `saveFile`.
 * @throws ApiError with status 400 if no part is chosen, or 404 if the patient
 * does not exist.
 */
export async function exportPersonalData(
	patientId: Id,
	contents: ExportContent[],
	format: ExportFormat,
): Promise<Blob> {
	return postForBlob(`/patients/${patientId}/personalData`, {
		contents,
		format,
	});
}

/**
 * Withdraws the patient's consent, which deletes the patient permanently, as
 * in "Træk samtykke tilbage".
 *
 * @remarks
 * The journal, notes, findings, images and signature are deleted too, and it
 * cannot be undone. Leave the patient's screens afterwards, since the patient
 * no longer exists.
 *
 * @param patientId - The patient who withdraws consent.
 * @returns Nothing; the backend answers 204.
 * @throws ApiError with status 404 if the patient does not exist.
 */
export async function withdrawConsent(patientId: Id): Promise<void> {
	return post(`/patients/${patientId}/consentWithdrawal`, {});
}

/**
 * Deletes the patient for good.
 *
 * @param patientId - The patient.
 * @param requestedByPatient - Whether the patient asked for it.
 */
export async function deletePatient(
	patientId: Id,
	requestedByPatient: boolean,
): Promise<void> {
	return post(
		`/patients/${patientId}/deletion?requestedByPatient=${requestedByPatient}`,
		{},
	);
}
