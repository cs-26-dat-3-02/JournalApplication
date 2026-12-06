import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";

/**
 * Lets the user keep a file the app received. On a tablet the file is written
 * to the cache and the share sheet opens, so it can be saved to Files or sent
 * on. The browser version is in `saveFile.web.ts`.
 *
 * @param blob - The file's content, e.g. from `postForBlob`.
 * @param name - The file name to suggest, e.g. `persondata-1.pdf`.
 */
export async function saveFile(blob: Blob, name: string): Promise<void> {
	const file = new File(Paths.cache, name);
	file.create({ overwrite: true });
	file.write(await toBase64(blob), { encoding: "base64" });
	await shareAsync(file.uri, { mimeType: blob.type || undefined });
}

/** React Native has no `Blob.arrayBuffer`, but `FileReader` can read a data URL. */
function toBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}
