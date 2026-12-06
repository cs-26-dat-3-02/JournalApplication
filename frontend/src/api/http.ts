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

/**
 * Calls the backend and parses its JSON answer.
 *
 * @param path - The path under `/api`, e.g. `/patients/1/overview`.
 * @param init - The method, headers and body, as for `fetch`. Leave it out for
 * a GET.
 * @returns The JSON as `T`, or `undefined` for a 204 answer, which has no body.
 * @throws ApiError if the backend answers with an error status.
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const res = await fetch(`${base}/api${path}`, {
		credentials: "include",
		...init,
	});
	if (!res.ok) {
		const body: { detail?: string } = await res.json().catch(() => ({}));
		throw new ApiError(res.status, body.detail ?? res.statusText);
	}
	return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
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
 * Sends multipart form data (e.g. an uploaded image plus fields) to the backend.
 *
 * @typeParam T - The type of the answer, `void` when the backend answers 204.
 * @param path - The path under `/api`, e.g. `/patients/1/consent`.
 * @param form - The `FormData` to send. `Content-Type` is left unset so `fetch`
 * writes the multipart boundary.
 * @returns The answer as `T`.
 * @throws ApiError if the backend answers with an error status.
 */
export function postForm<T>(path: string, form: FormData): Promise<T> {
	return request<T>(path, {
		method: "POST",
		body: form,
	});
}

/**
 * Appends an `ImageFile` to a `FormData` in a way that works on both web
 * (`Blob`) and React Native (`{ uri, name, type }`).
 */
export async function appendImageFile(
	form: FormData,
	field: string,
	file: ImageFile,
): Promise<void> {
	if (Platform.OS === "web") {
		const res = await fetch(file.uri);
		const blob = await res.blob();
		form.append(field, blob, file.name);
		return;
	}
	form.append(field, {
		uri: file.uri,
		name: file.name,
		type: file.type,
	} as unknown as Blob);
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
