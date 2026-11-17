import { expect, type Page, test } from "@playwright/test";

/** Collects everything the app writes with console.log, so we can check which callback ran. */
function collectLogs(page: Page) {
	const logs: string[] = [];
	page.on("console", (message) => logs.push(message.text()));
	return logs;
}

test.describe("AppHeader", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
	});

	test("shows the clinic and the logged-in user", async ({ page }) => {
		await expect(page.getByText("Kliniknavn")).toBeVisible();
		await expect(page.getByText("Bruger Brugersen")).toBeVisible();
		await expect(page.getByText("Klinikadministrator")).toBeVisible();
	});

	test("has no tabs on the patient list", async ({ page }) => {
		await expect(page.getByText("Samlet journal")).toHaveCount(0);
	});

	test("logo leads to the front page", async ({ page }) => {
		const logs = collectLogs(page);
		await page.getByRole("link", { name: "Til forsiden" }).click();
		await expect.poll(() => logs).toContain("hjem");
	});

	test("profile menu opens and closes when clicking outside", async ({
		page,
	}) => {
		await page.getByText("Bruger Brugersen").click();
		await expect(page.getByText("Min profil")).toBeVisible();
		await expect(page.getByText("Log ud")).toBeVisible();

		// Click far away from the menu, in the empty part of the page.
		await page.mouse.click(10, 500);
		await expect(page.getByText("Min profil")).toHaveCount(0);
	});

	test("choosing a menu item reports it and closes the menu", async ({
		page,
	}) => {
		const logs = collectLogs(page);
		await page.getByText("Bruger Brugersen").click();
		await page.getByText("Log ud").click();

		await expect.poll(() => logs).toContain("logOut");
		await expect(page.getByText("Min profil")).toHaveCount(0);
	});
});
