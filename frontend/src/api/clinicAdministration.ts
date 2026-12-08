import type { Id } from "../types/common";
import type {
	ClinicData,
	ClinicOverview,
	FootCarePractitioner,
	Patient,
	PersonData,
	RetentionPeriod,
	Role,
} from "../types/organisation";
import { get } from "./http";

export async function getClinicOverview(clinicId: Id): Promise<ClinicOverview> {
	return get(`/clinics/${clinicId}/overview`);
}

export async function editClinicInfo(
	clinicId: Id,
	data: ClinicData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function setRetentionPeriod(
	clinicId: Id,
	period: RetentionPeriod,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function createEmployee(
	clinicId: Id,
	data: PersonData,
	role: Role,
): Promise<FootCarePractitioner> {
	throw new Error("Not implemented");
}

export async function getEmployees(
	clinicId: Id,
): Promise<FootCarePractitioner[]> {
	throw new Error("Not implemented");
}

export async function searchEmployee(
	clinicId: Id,
	query: string,
): Promise<FootCarePractitioner[]> {
	throw new Error("Not implemented");
}

export async function editEmployeeRole(
	employeeId: Id,
	role: Role,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function deactivateEmployee(employeeId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function getUpcomingDeletions(clinicId: Id): Promise<Patient[]> {
	throw new Error("Not implemented");
}
