import { expect, type Page, test } from "@playwright/test";

// Runs against the backend with the dev seed, like app.spec.ts: docker compose
// up -d db, then ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev in backend/.

/**
 * Logs in as the dev seed's user and opens patient 1, Test Testesen.
 *
 * @param page - The page Playwright gives the test.
 */
async function openPatient(page: Page) {
	await page.goto("/");
	await page.getByPlaceholder("[e-mail]").fill("bruger@kliniknavn.dk");
	await page.getByPlaceholder("••••••••••••").fill("not-a-real-hash");
	await page.getByText("Log ind →").click();
	await page.getByText("Åben journal ›").click();
}

/**
 * Purpose: The export of personal data cannot be sent with nothing chosen. The
 * backend refuses an empty export, and the practitioner only saw that it could
 * not be exported, without knowing why.
 *
 * Opens the export dialog for patient 1, where nothing is chosen, and expects
 * "Eksportér" to be disabled. After choosing master and health data it is
 * enabled, and pressing it downloads the PDF.
 */
test("export needs at least one part", async ({ page }) => {
	await openPatient(page);
	await page.getByText("Eksportér persondata").click();

	const exportButton = page.getByRole("button", {
		name: "Eksportér",
		exact: true,
	});
	await expect(exportButton).toBeDisabled();

	await page.getByText("Stamdata og sundhedsdata").click();
	await expect(exportButton).toBeEnabled();

	const download = page.waitForEvent("download");
	await exportButton.click();
	expect((await download).suggestedFilename()).toBe("persondata-1.pdf");
});
