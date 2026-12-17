import Constants from "expo-constants";
import { Directory, File as ExpoFile, Paths } from "expo-file-system";
import { Platform } from "react-native";
import type { FileReference, ImageFile } from "../types/common";

const DEV_BACKEND_PORT = 8080;
const EXPO_WEB_DEV_PORT = "8081";

/**
 * Resolves the backend origin.
 *
 * - `EXPO_PUBLIC_API_URL` always wins (production mobile builds set an `https://` URL here).
 * - On web, when served over HTTPS or on the same origin as the backend/reverse proxy
 *   (any port other than Expo's dev server on 8081), use `window.location.origin` directly so
 *   encrypted HTTPS requests stay on the proxy port.
 * - During local Expo dev (web port 8081 or Expo Go on a LAN tablet), point to port 8080 on the
 *   same host.
 */
function baseUrl(): string {
	const env = process.env.EXPO_PUBLIC_API_URL;
	if (env) return env.replace(/\/$/, "");
	if (Platform.OS === "web") {
		if (
			window.location.protocol === "https:" ||
			window.location.port !== EXPO_WEB_DEV_PORT
		) {
			return window.location.origin;
		}
		return `${window.location.protocol}//${window.location.hostname}:${DEV_BACKEND_PORT}`;
	}
	const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
	return `http://${host}:${DEV_BACKEND_PORT}`;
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
 * Turns an inline `data:` URI into raw bytes (`Uint8Array`).
 *
 * A `data:` URI has the format `data:<mime>[;base64],<payload>`:
 * - Base64 payloads (e.g. `data:image/png;base64,iVBOR...`) are decoded with
 *   `atob` and copied byte-by-byte into a `Uint8Array`.
 * - Plain / URL-encoded payloads (e.g. `data:image/svg+xml;charset=utf-8,...`,
 *   used by the signature pad on native) are URL-decoded and UTF-8 encoded.
 *
 * @param uri - The `data:` URI.
 * @returns The bytes.
 * @throws Error if the URI has no comma, so it is not a valid `data:` URI.
 */
function dataUriToBytes(uri: string): Uint8Array {
	const comma = uri.indexOf(",");
	if (comma === -1) throw new Error("Invalid data URI");

	const meta = uri.slice(0, comma);
	const payload = uri.slice(comma + 1);

	if (meta.endsWith(";base64")) {
		const binary = atob(payload);
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) {
			bytes[i] = binary.charCodeAt(i);
		}
		return bytes;
	}
	return new TextEncoder().encode(decodeURIComponent(payload));
}

/**
 * Wraps an `ImageFile` in the shape Expo SDK 58's native `fetch` expects for
 * `FormData` file uploads.
 *
 * Why this is needed:
 * - Older React Native allowed `form.append(name, { uri, name, type })`.
 * - Starting in Expo SDK 58, the global `fetch` is Expo's own implementation,
 *   which rejects `{ uri }` objects with `Unsupported FormDataPart implementation`.
 * - Instead, it accepts any object with `name` (used as the multipart
 *   `filename`), `type` (used as the part's `Content-Type`), and a `bytes()`
 *   method returning the file's raw `Uint8Array`:
 *   - For `data:` URIs (in-memory files like the consent signature), we decode
 *     the URI directly with `dataUriToBytes`.
 *   - For local files (`file://` or Android `content://` URIs from the camera
 *     or image picker), `expo-file-system`'s `File.bytes()` reads the bytes
 *     from disk.
 *
 * @param file - The file to upload.
 * @returns The part to put in the `FormData`.
 */
function toNativeFormPart(file: ImageFile) {
	return {
		name: file.name,
		type: file.type,
		bytes: () =>
			file.uri.startsWith("data:")
				? Promise.resolve(dataUriToBytes(file.uri))
				: new ExpoFile(file.uri).bytes(),
	};
}

/**
 * Sends text fields and files to the backend as `multipart/form-data`.
 *
 * @remarks
 * Use it when a request includes a file, e.g. a foot photo or consent
 * signature. JSON data goes along as a text field with `JSON.stringify`, since
 * React Native cannot set a content type per text part. The browser and native
 * platforms serialize file parts differently, so each platform converts an
 * `ImageFile` into the format its `FormData` / `fetch` expects.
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
			// TypeScript's DOM FormData type only allows `string | Blob`, so cast
			// our Expo-compatible `{ name, type, bytes() }` part to `Blob`.
			form.append(name, toNativeFormPart(value) as unknown as Blob);
		}
	}
	// No Content-Type header: fetch sets it with the multipart boundary.
	return request<T>(path, { method: "POST", body: form });
}

/**
 * Builds the URL of a stored file, for `<AuthImage source={{ uri: fileUrl(file) }} />`.
 *
 * @param file - The path the backend sent, e.g. `closeups/301-1.jpg`.
 * @returns The full URL of the file on the backend.
 */
export function fileUrl(file: FileReference): string {
	return `${base}/api/files/${file}`;
}

const FILES_PREFIX = `${base}/api/files/`;
const AUTH_FILES_DIR = "auth-files";
const cachedFileUris = new Map<string, string>();
const pendingFileUris = new Map<string, Promise<string>>();

/**
 * Synchronously returns a displayable URI for a stored backend file if one is
 * already available without a network request.
 *
 * - On web, `<img>` sends the browser's `JSESSIONID` cookie directly, so the
 *   backend URL works as-is.
 * - On native (Android/iOS), React Native's `<Image>` loader does not share
 *   cookies with Expo's `fetch`, so `/api/files/...` requests get 401. We
 *   download them through `send()` and cache them under `Paths.cache`.
 *
 * @param url - The file's address from the backend.
 * @returns A URI the image can show, or `null` if the file must be downloaded first.
 */
export function getCachedFileUri(url: string): string | null {
	if (Platform.OS === "web" || !url.startsWith(FILES_PREFIX)) {
		return url;
	}
	const cached = cachedFileUris.get(url);
	if (!cached) return null;
	try {
		if (new ExpoFile(cached).exists) return cached;
	} catch {
		// An invalid cache path is treated as a cache miss, so render never throws.
	}
	cachedFileUris.delete(url);
	return null;
}

/**
 * Downloads a backend `/api/files/...` URL using the authenticated `fetch`
 * session and caches it locally so native `<Image>` can render it. Concurrent
 * requests for the same URL share one download.
 *
 * @param url - The file's address from the backend.
 * @returns A URI the image can show.
 */
export async function resolveFileUri(url: string): Promise<string> {
	const cached = getCachedFileUri(url);
	if (cached) return cached;

	const existing = pendingFileUris.get(url);
	if (existing) return existing;

	const task = (async () => {
		const relative = url.slice(FILES_PREFIX.length);
		const res = await send(`/files/${relative}`);
		const bytes = new Uint8Array(await res.arrayBuffer());
		const safeName = relative.replace(/[^a-zA-Z0-9._-]/g, "_");
		const target = new ExpoFile(Paths.cache, AUTH_FILES_DIR, safeName);
		target.create({ intermediates: true, overwrite: true });
		await target.write(bytes);
		cachedFileUris.set(url, target.uri);
		return target.uri;
	})().finally(() => {
		pendingFileUris.delete(url);
	});

	pendingFileUris.set(url, task);
	return task;
}

/** Removes cached authenticated files from memory and native cache storage. */
export function clearFileCache(): void {
	cachedFileUris.clear();
	pendingFileUris.clear();
	if (Platform.OS !== "web") {
		const dir = new Directory(Paths.cache, AUTH_FILES_DIR);
		if (dir.exists) {
			dir.delete();
		}
	}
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
