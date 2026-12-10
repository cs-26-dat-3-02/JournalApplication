import Constants from "expo-constants";
import { Platform } from "react-native";
import type { FileReference, ImageFile } from "../types/common";

const PORT = 8080;

/**
 * The backend runs on the same host as the Expo dev server, so a tablet on the
 * LAN reaches it without configuration. `EXPO_PUBLIC_API_URL` overrides this.
 *
 * @returns The backend's address without a trailing slash, e.g.
 * `http://192.168.1.20:8080`.
 */
function baseUrl(): string {
	const env = process.env.EXPO_PUBLIC_API_URL;
	if (env) return env.replace(/\/$/, "");
	if (Platform.OS === "web") {
		return `${window.location.protocol}//${window.location.hostname}:${PORT}`;
	}
	const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
	return `http://${host}:${PORT}`;
}

const base = baseUrl();

/**
 * Thrown by `get` and `post` when the backend answers with an error status.
 */
export class ApiError extends Error {
	/**
	 * @param status - The HTTP status, e.g. `404` or `409`.
	 * @param message - The `detail` the backend sent, or the status text.
	 */
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

let onLocked: (() => void) | null = null;

/**
 * Sets the function that is called when the backend says the screen is locked.
 *
 * @param handler - The function, or `null` to remove it.
 */
export function setOnLocked(handler: (() => void) | null): void {
	onLocked = handler;
}

/**
 * Calls the backend.
 *
 * @param path - The path under `/api`, e.g. `/patients/1/overview`.
 * @param init - The method, headers and body, as for `fetch`. Leave it out for
 * a GET.
 * @returns The answer, with a successful status.
 * @throws ApiError if the backend answers with an error status.
 */
async function send(path: string, init?: RequestInit): Promise<Response> {
	const res = await fetch(`${base}/api${path}`, {
		credentials: "include",
		...init,
	});
	if (!res.ok) {
		if (res.status === 423) {
			onLocked?.();
		}
		const body: { detail?: string } = await res.json().catch(() => ({}));
		throw new ApiError(res.status, body.detail ?? res.statusText);
	}
	return res;
}

/**
 * Calls the backend and parses its JSON answer.
 *
 * @param path - The backend path, e.g. `/patients`.
 * @param init - Method, headers and body for the call.
 * @returns The JSON as `T`, or `undefined` for a 204 answer, which has no body.
 * @throws ApiError if the backend answers with an error status.
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const res = await send(path, init);
	// An empty body (204, or 201 without content) gives undefined.
	const text = await res.text();
	return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Fetches data from the backend.
 *
 * @typeParam T - The type of the JSON. It is not checked at runtime, so it must
 * match the backend's JSON.
 * @param path - The path under `/api`, e.g. `/patients/1/overview`.
 * @returns The JSON as `T`.
 * @throws ApiError if the backend answers with an error status.
 */
export function get<T>(path: string): Promise<T> {
	return request<T>(path);
}

/**
 * Sends data to the backend as JSON.
 *
 * @typeParam T - The type of the answer, `void` when the backend answers 204.
 * @param path - The path under `/api`, e.g. `/journal-notes/3/corrections`.
 * @param body - The data to send, turned into JSON with `JSON.stringify`.
 * @returns The answer as `T`.
 * @throws ApiError if the backend answers with an error status.
 */
export function post<T>(path: string, body: unknown): Promise<T> {
	return request<T>(path, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

/**
 * Sends data to the backend as JSON with PUT, e.g. to replace a clinic.
 *
 * @typeParam T - The type of the answer, `void` when the backend answers 204.
 * @param path - The path under `/api`, e.g. `/system/clinics/1`.
 * @param body - The data to send, turned into JSON with `JSON.stringify`.
 * @returns The answer as `T`.
 * @throws ApiError if the backend answers with an error status.
 */
export function put<T>(path: string, body: unknown): Promise<T> {
	return request<T>(path, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

/**
 * Sends data to the backend as JSON with PATCH, to change part of something.
 *
 * @typeParam T - The type of the answer, `void` when the backend answers 204.
 * @param path - The path under `/api`, e.g. `/journal-notes/3/text`.
 * @param body - The data to send, turned into JSON with `JSON.stringify`.
 * @returns The answer as `T`.
 * @throws ApiError if the backend answers with an error status.
 */
export function patch<T>(path: string, body: unknown): Promise<T> {
	return request<T>(path, {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

/**
 * Sends data to the backend as JSON and gets a file back, e.g. an export.
 *
 * @remarks
 * Use it instead of `post` when the answer is a file and not JSON, so the
 * content is not parsed.
 *
 * @param path - The path under `/api`, e.g. `/patients/1/personalData`.
 * @param body - The data to send, turned into JSON with `JSON.stringify`.
 * @returns The file's content. Save it with `saveFile`.
 * @throws ApiError if the backend answers with an error status.
 */
export async function postForBlob(path: string, body: unknown): Promise<Blob> {
	const res = await send(path, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	return res.blob();
}

/**
 * Sends text fields and files to the backend as `multipart/form-data`.
 *
 * @remarks
 * Use it when a request includes a file, e.g. the consent signature. JSON
 * data goes along as a text field with `JSON.stringify`, since React Native
 * cannot set a content type per part. The browser and React Native build the
 * form differently, so a file is added in the way the platform expects.
 *
 * @typeParam T - The type of the answer, `void` when the backend answers 204.
 * @param path - The path under `/api`, e.g. `/patients/1/consentRegistration`.
 * @param fields - The parts to send: a string is a text field, an `ImageFile`
 * is uploaded as a file.
 * @returns The answer as `T`.
 * @throws ApiError if the backend answers with an error status.
 */
export async function postForm<T>(
	path: string,
	fields: Record<string, string | ImageFile>,
): Promise<T> {
	const form = new FormData();
	for (const [name, value] of Object.entries(fields)) {
		if (typeof value === "string") {
			form.append(name, value);
		} else if (Platform.OS === "web") {
			// The browser's FormData only takes a Blob, so read the file from its URI.
			const blob = await (await fetch(value.uri)).blob();
			form.append(name, blob, value.name);
		} else {
			// React Native's FormData uploads `{ uri, name, type }` itself.
			form.append(name, value as unknown as Blob);
		}
	}
	// No Content-Type header: fetch sets it with the multipart boundary.
	return request<T>(path, { method: "POST", body: form });
}

/**
 * Builds the URL of a stored file, for `<Image source={{ uri: fileUrl(file) }} />`.
 *
 * @param file - The path the backend sent, e.g. `closeups/301-1.jpg`.
 * @returns The full URL of the file on the backend.
 */
export function fileUrl(file: FileReference): string {
	return `${base}/api/files/${file}`;
}

/**
 * Deletes something on the backend.
 *
 * @param path - The path under `/api`, e.g. `/finding-registrations/4`.
 * @throws ApiError if the backend answers with an error status.
 */
export function del(path: string): Promise<void> {
	return request<void>(path, { method: "DELETE" });
}
