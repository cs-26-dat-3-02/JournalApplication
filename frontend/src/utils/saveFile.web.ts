/**
 * Lets the user keep a file the app received, e.g. a data export, as a normal
 * browser download.
 *
 * @remarks
 * The browser version of `saveFile.ts`, which Metro picks on web. The file is
 * downloaded through a temporary link to an object URL.
 *
 * @param blob - The file's content, e.g. from `postForBlob`.
 * @param name - The file name to suggest, e.g. `persondata-1.pdf`.
 * @returns A promise that resolves once the download has started.
 */
export async function saveFile(blob: Blob, name: string): Promise<void> {
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	// Wait 10 seconds (10_000 ms) before revoking, since some browsers start the download after `click` returns.
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
