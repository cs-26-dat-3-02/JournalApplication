import { expect, type Page, test } from "@playwright/test";

// Runs against the backend with the dev seed: docker compose up -d db, then
// ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev in backend/.
// Unlike the JUnit tests nothing is rolled back, so a test that changes data
// must still pass when it has run before.

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Logs in as the dev seed's user, which opens the clinic's patient list.
 *
 * @param page - The page Playwright gives the test.
 */
async function logIn(page: Page) {
	await page.goto("/");
	await page.getByPlaceholder("[e-mail]").fill("bruger@kliniknavn.dk");
	await page.getByPlaceholder("••••••••••••").fill("not-a-real-hash");
	await page.getByText("Log ind →").click();
}

/**
 * Logs in and opens patient 1, Test Testesen, from the patient list.
 *
 * @param page - The page Playwright gives the test.
 */
async function openPatient(page: Page) {
	await logIn(page);
	await page.getByText("Test Testesen").click();
}

/**
 * Opens the note from `date` in the patient overview's journal history, the
 * way a practitioner finds an earlier consultation.
 *
 * @param page - The page Playwright gives the test.
 * @param date - The note's date as the list shows it, e.g. `"09.10.2026"`.
 */
async function openNote(page: Page, date: string) {
	await openPatient(page);
	await page.getByRole("button", { name: new RegExp(`^${date}`) }).click();
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

/**
 * Purpose: Logging in opens the clinic's patient list, and a patient opens on
 * the overview with their active findings. If the frontend and the API
 * disagreed on the request or the JSON, the list or the findings would be
 * empty.
 *
 * The seed has one patient, with an active Nedgroet negl among the findings.
 * Not a count, because new-note.spec.ts may have a draft finding open.
 */
test("opens a patient from the patient list", async ({ page }) => {
	await logIn(page);
	await expect(
		page.getByRole("textbox", { name: "Søg patient" }),
	).toBeVisible();
	await page.getByText("Test Testesen").click();
	await expect(page.getByText("Aktive fund")).toBeVisible();
	await expect(page.getByText("Nedgroet negl")).toBeVisible();
});

/**
 * Purpose: The combined journal shows the course of treatment for one field
 * across all approved notes.
 *
 * The default is the subjective field over all time, and the seed has three
 * approved notes, so "3 noteringer" is expected. Draft note 4 must not count.
 */
test("shows the combined journal", async ({ page }) => {
	await openPatient(page);
	await page.getByRole("button", { name: "Samlet journal" }).click();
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
 * Purpose: A consultation that was started and left before anything was saved
 * must not break the note history. Such a draft has no save time, and showing
 * it used to crash the history and leave a white screen.
 *
 * The answer to the patient's notes gets an extra draft from 24.12.2026 with
 * no save time, the way the backend sends a draft "Ny notering" has only just
 * created. The history must still show note 09.10.2026 and leave the empty
 * draft out. The draft is only in the answer, so nothing is left in the
 * database.
 */
test("leaves a draft that was never saved out of the history", async ({
	page,
}) => {
	await page.route("**/api/patients/1/journal-notes", async (route) => {
		if (route.request().method() !== "GET") return route.continue();
		const response = await route.fetch();
		const notes = (await response.json()) as Record<string, unknown>[];
		const draft = {
			...notes[0],
			id: 999_999,
			state: "draft",
			createdDate: "2026-12-24",
			approvedDate: null,
			lastSaved: null,
			corrections: [],
		};
		await route.fulfill({ response, json: [draft, ...notes] });
	});
	await openPatient(page);
	await page.getByRole("button", { name: "Samlet journal" }).click();
	await page.getByText("Tidligere noteringer").click();
	await expect(
		page.getByRole("button", { name: /^09\.10\.2026/ }),
	).toBeVisible();
	await expect(page.getByRole("button", { name: /^24\.12\.2026/ })).toHaveCount(
		0,
	);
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
 * must open the patient list again without showing the login form.
 */
test("stays logged in after a reload", async ({ page }) => {
	await logIn(page);
	await expect(page.getByText("Test Testesen")).toBeVisible();
	await page.reload();
	await expect(page.getByText("Test Testesen")).toBeVisible();
	await expect(page.getByText("Log ind →")).toHaveCount(0);
});
