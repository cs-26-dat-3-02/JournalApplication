import { expect, type Page, test } from "@playwright/test";

// The preferences are answered by the test and not the backend, since all the
// tests log in as the same user and would otherwise get each other's language.

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type SavedPreferences = {
	language: string;
	textSize: string;
	lockAfterMinutes: number;
};

/**
 * Answers the preferences calls from memory, so a saved change is what the app gets next time.
 *
 * @param page - The page Playwright gives the test.
 * @param saved - The preferences the user starts with.
 */
async function fakePreferences(page: Page, saved: SavedPreferences) {
	let current = saved;
	await page.route("**/api/user/settings/preferences", async (route) => {
		const request = route.request();
		const headers = {
			"access-control-allow-origin": request.headers().origin ?? "*",
			"access-control-allow-credentials": "true",
			"access-control-allow-headers": "content-type",
		};
		if (request.method() === "GET") {
			await route.fulfill({ headers, json: current });
			return;
		}
		if (request.method() === "POST") current = request.postDataJSON();
		await route.fulfill({ headers, status: 204 });
	});
}

/**
 * Logs in as the dev seed's user.
 *
 * @param page - The page Playwright gives the test.
 */
async function logIn(page: Page) {
	await page.goto("/");
	await page.getByPlaceholder("[e-mail]").fill("bruger@kliniknavn.dk");
	await page.getByPlaceholder("••••••••••••").fill("not-a-real-hash");
	await page.getByText("Log ind →").click();
	await expect(page.getByText("Test Testesen")).toBeVisible();
}

/**
 * Reads how large the patient's name in the patient list is drawn.
 *
 * @param page - The page Playwright gives the test.
 * @returns The font size in pixels.
 */
async function nameSize(page: Page): Promise<number> {
	return page
		.getByText("Test Testesen")
		.evaluate((element) =>
			Number.parseFloat(getComputedStyle(element).fontSize),
		);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

/**
 * Purpose: A user who needs larger text or another language chooses it once and has it again the
 * next time the app opens.
 *
 * The user starts with Danish and normal text and saves English and extra large text. The page must
 * change at once, and after a reload the patient list must still be in English with 1.3 times
 * larger text.
 */
test("applies saved language and text size", async ({ page }) => {
	await fakePreferences(page, {
		language: "DA",
		textSize: "NORMAL",
		lockAfterMinutes: 15,
	});
	await logIn(page);
	const before = await nameSize(page);

	await page.getByRole("button", { name: "Profilmenu" }).click();
	await page.getByText("Præferencer").click();
	await page.getByRole("button", { name: "Sprog" }).click();
	await page.getByRole("menuitem", { name: "English" }).click();
	await page.getByRole("tab", { name: "Ekstra stor" }).click();
	await page.getByText("Gem ændringer").click();
	await expect(
		page.getByText("Your preferences have been saved."),
	).toBeVisible();

	await page.reload();
	await expect(
		page.getByRole("textbox", { name: "Search patient" }),
	).toBeVisible();
	expect(await nameSize(page)).toBeCloseTo(before * 1.3, 1);
});

/**
 * Purpose: An unattended tablet locks by itself, so others cannot read patient data on it.
 *
 * The user's lock time is 5 minutes. A key press after 4 minutes must postpone the lock, so nothing
 * happens after 8 minutes, but 5 minutes after the key press the lock screen must ask for the
 * password.
 */
test("locks the screen when the user is idle", async ({ page }) => {
	await page.clock.install();
	await fakePreferences(page, {
		language: "DA",
		textSize: "NORMAL",
		lockAfterMinutes: 5,
	});
	await logIn(page);

	await page.clock.runFor("04:00");
	await page.keyboard.press("Shift");
	await page.clock.runFor("04:00");
	await expect(page.getByText("Skærm låst")).toBeHidden();

	await page.clock.runFor("01:01");
	await expect(page.getByText("Skærm låst")).toBeVisible();
	await page.getByPlaceholder("Indtast adgangskode").fill("not-a-real-hash");
	await page.getByText("Lås op", { exact: true }).click();
	await expect(page.getByText("Skærm låst")).toBeHidden();
});
