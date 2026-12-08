import { expect, type Page, test } from "@playwright/test";

// Runs against the backend with the dev seed: docker compose up -d db, then
// ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev in backend/.
// Unlike the JUnit tests nothing is rolled back, so a test that changes data
// must still pass when it has run before.

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Logs in as the dev seed's user, which opens the combined journal.
 *
 * @param page - The page Playwright gives the test.
 */
async function logIn(page: Page) {
	await page.goto("/");
	await page.getByPlaceholder("[e-mail]").fill("bruger@kliniknavn.dk");
	await page.getByPlaceholder("••••••••••••").fill("Test1234!");
	await page.getByText("Log ind →").click();
}

/**
 * Opens the journal, switches to the note history and opens the note from
 * `date`, the way a practitioner finds an earlier consultation.
 *
 * @param page - The page Playwright gives the test.
 * @param date - The note's date as the list shows it, e.g. `"09.10.2026"`.
 */
async function openNote(page: Page, date: string) {
	await logIn(page);
	await page.getByRole("tab", { name: "Tidligere noteringer" }).click();
	await page.getByRole("button", { name: new RegExp(date) }).click();
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

/**
 * Purpose: The journal opens on the combined journal, so the practitioner sees
 * the course of treatment for one field before anything else. If the frontend
 * and the API disagreed on the request or the JSON, this would be empty.
 *
 * The default is the subjective field over all time, and the seed has three
 * approved notes, so "3 noteringer" is expected. Draft note 4 must not count.
 */
test("shows the combined journal", async ({ page }) => {
	await logIn(page);
	await expect(page.getByText("Subjektiv · samlet tekst")).toBeVisible();
	await expect(page.getByText("3 noteringer")).toBeVisible();
});

/**
 * Purpose: A practitioner can correct an approved note from the app, and the
 * text it replaces stays visible, so the journal is never changed without a
 * trace.
 *
 * Note 09.10.2026 is approved. The new treatment plan includes `Date.now()`,
 * because the database is not reset between runs and correcting a field to the
 * text it already has stores no correction. After saving, the confirmation is
 * shown and the field offers to show the previous text.
 */
test("corrects an approved note and keeps the previous text", async ({
	page,
}) => {
	await openNote(page, "09.10.2026");
	await page.getByText("Ret tekst").click();
	await page
		.getByLabel("Behandlingsplan")
		.fill(`Fortsat aflastning. Kontrol om 3 uger (${Date.now()}).`);
	await page.getByText("Gem rettelse").click();
	await expect(page.getByText("Rettelsen er gemt")).toBeVisible();
	await expect(page.getByText(/vis tidligere tekst/)).toBeVisible();
});

/**
 * Purpose: A finding in a note links to its development, so the practitioner
 * can go from one consultation to how the finding has changed over time.
 *
 * Note 09.10.2026 has a registration of Hård ligtorn. Following the link must
 * open the development screen, recognised by its "Udvikling · nyeste først"
 * heading.
 */
test("opens a finding's development from a note", async ({ page }) => {
	await openNote(page, "09.10.2026");
	await page.getByRole("link", { name: /Hård ligtorn/ }).click();
	await expect(page.getByText("Udvikling · nyeste først")).toBeVisible();
});

/**
 * Purpose: A registration's close-ups can be opened full size and closed again,
 * so the practitioner can compare the photos without leaving the screen.
 *
 * The Nedgroet negl registration at note 09.10.2026 has two close-ups. Opening
 * the viewer must show both with their "Taget …" time, and closing it must
 * remove them again.
 */
test("shows a registration's close-ups", async ({ page }) => {
	await openNote(page, "09.10.2026");
	await page.getByRole("link", { name: /Nedgroet negl/ }).click();
	await page.getByRole("button", { name: "Vis 2 nærbilleder" }).click();
	await expect(page.getByText(/^Taget /)).toHaveCount(2);
	await page.getByRole("button", { name: "Luk" }).click();
	await expect(page.getByText(/^Taget /)).toHaveCount(0);
});

/**
 * Purpose: The session cookie keeps the practitioner logged in, so reloading
 * the app does not send them back to the login screen.
 *
 * After logging in and reloading, the app asks `/user/me` who is logged in and
 * must open the combined journal again without showing the login form.
 */
test("stays logged in after a reload", async ({ page }) => {
	await logIn(page);
	await expect(page.getByText("Subjektiv · samlet tekst")).toBeVisible();
	await page.reload();
	await expect(page.getByText("Subjektiv · samlet tekst")).toBeVisible();
	await expect(page.getByText("Log ind →")).toHaveCount(0);
});
