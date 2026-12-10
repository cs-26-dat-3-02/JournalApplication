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

/**
 * Gets the clinic's name, address, phone and retention period.
 *
 * @param clinicId - The clinic.
 * @returns The clinic's basic data.
 */
export async function getClinicOverview(clinicId: Id): Promise<ClinicOverview> {
	return get(`/clinics/${clinicId}/overview`);
}

/**
 * Saves the clinic's name, address, phone and logo.
 *
 * @param _clinicId - The clinic.
 * @param _data - The new data.
 * @throws Error always, because it is not implemented yet.
 */
export async function editClinicInfo(
	_clinicId: Id,
	_data: ClinicData,
): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Sets how many years the clinic keeps patient data.
 *
 * @param _clinicId - The clinic.
 * @param _period - 5, 7 or 10 years.
 * @throws Error always, because it is not implemented yet.
 */
export async function setRetentionPeriod(
	_clinicId: Id,
	_period: RetentionPeriod,
): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Creates an employee in the clinic.
 *
 * @param _clinicId - The clinic.
 * @param _data - The employee's name and contact info.
 * @param _role - The employee's role.
 * @returns The new employee.
 * @throws Error always, because it is not implemented yet.
 */
export async function createEmployee(
	_clinicId: Id,
	_data: PersonData,
	_role: Role,
): Promise<FootCarePractitioner> {
	throw new Error("Not implemented");
}

/**
 * Gets all employees of the clinic.
 *
 * @param _clinicId - The clinic.
 * @returns The employees.
 * @throws Error always, because it is not implemented yet.
 */
export async function getEmployees(
	_clinicId: Id,
): Promise<FootCarePractitioner[]> {
	throw new Error("Not implemented");
}

/**
 * Searches the clinic's employees.
 *
 * @param _clinicId - The clinic.
 * @param _query - The search text.
 * @returns The employees that match.
 * @throws Error always, because it is not implemented yet.
 */
export async function searchEmployee(
	_clinicId: Id,
	_query: string,
): Promise<FootCarePractitioner[]> {
	throw new Error("Not implemented");
}

/**
 * Changes an employee's role.
 *
 * @param _employeeId - The employee.
 * @param _role - The new role.
 * @throws Error always, because it is not implemented yet.
 */
export async function editEmployeeRole(
	_employeeId: Id,
	_role: Role,
): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Deactivates an employee so they can no longer log in.
 *
 * @param _employeeId - The employee.
 * @throws Error always, because it is not implemented yet.
 */
export async function deactivateEmployee(_employeeId: Id): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Gets the patients whose data will soon be deleted because of the retention
 * period.
 *
 * @param _clinicId - The clinic.
 * @returns The patients.
 * @throws Error always, because it is not implemented yet.
 */
export async function getUpcomingDeletions(_clinicId: Id): Promise<Patient[]> {
	throw new Error("Not implemented");
}
