import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";

/**
 * Lets the user keep a file the app received, e.g. a data export.
 *
 * @remarks
 * A tablet has no download folder, so the file is written to the app's cache
 * and the share sheet opens, where it can be saved to Files or sent on. Metro
 * picks `saveFile.web.ts` instead in the browser.
 *
 * @param blob - The file's content, e.g. from `postForBlob`.
 * @param name - The file name to suggest, e.g. `persondata-1.pdf`.
 * @returns A promise that resolves when the share sheet is closed.
 */
export async function saveFile(blob: Blob, name: string): Promise<void> {
	const file = new File(Paths.cache, name);
	file.create({ overwrite: true });
	file.write(await toBase64(blob), { encoding: "base64" });
	await shareAsync(file.uri, { mimeType: blob.type || undefined });
}

/**
 * Reads a blob as base64, the form `File.write` takes binary content in.
 *
 * @remarks
 * React Native has no `Blob.arrayBuffer`, but `FileReader` can read a data
 * URL, whose content after the comma is base64.
 *
 * @param blob - The content to read.
 * @returns The content as base64, without the `data:` prefix.
 */
function toBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		// Index 1 is the base64 payload after the "data:<mime>;base64," prefix.
		reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}
