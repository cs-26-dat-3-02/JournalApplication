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
	return get(`/clinic/${clinicId}/overview`);
}

export async function editClinicInfo(
	_clinicId: Id,
	_data: ClinicData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function setRetentionPeriod(
	_clinicId: Id,
	_period: RetentionPeriod,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function createEmployee(
	_clinicId: Id,
	_data: PersonData,
	_role: Role,
): Promise<FootCarePractitioner> {
	throw new Error("Not implemented");
}

export async function getEmployees(
	_clinicId: Id,
): Promise<FootCarePractitioner[]> {
	throw new Error("Not implemented");
}

export async function searchEmployee(
	_clinicId: Id,
	_query: string,
): Promise<FootCarePractitioner[]> {
	throw new Error("Not implemented");
}

export async function editEmployeeRole(
	_employeeId: Id,
	_role: Role,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function deactivateEmployee(_employeeId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function getUpcomingDeletions(_clinicId: Id): Promise<Patient[]> {
	throw new Error("Not implemented");
}
