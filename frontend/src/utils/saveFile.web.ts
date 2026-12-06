/**
 * Lets the user keep a file the app received, as a normal browser download.
 * The tablet version is in `saveFile.ts`.
 *
 * @param blob - The file's content, e.g. from `postForBlob`.
 * @param name - The file name to suggest, e.g. `persondata-1.pdf`.
 */
export async function saveFile(blob: Blob, name: string): Promise<void> {
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	// Revoked later, since some browsers start the download after `click` returns.
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
