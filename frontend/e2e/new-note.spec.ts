import { expect, test } from "@playwright/test";

// Runs against the backend with the dev seed, like app.spec.ts. The test ends
// by deleting its draft, so the seed's notes and findings are unchanged after
// it and the other tests can count on them. Approval is covered by
// NoteFlowApiTest in the backend.

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

/**
 * Purpose: A practitioner can go through a new consultation in steps 1–5, and
 * a finding marked and described along the way ends up in the note's text.
 *
 * Patient 1 gets a new draft. Step 2 keeps the foot drawings, step 3 marks a
 * Revne / fissur on the right foot's top, and step 4 describes it. Step 5 must
 * then have collected the description into the objective and the plan. Deleting
 * the draft must delete it on the server and lead back to the patient.
 */
test("walks a new note through steps 1–5", async ({ page }) => {
	await page.goto("/");
	await page.getByPlaceholder("[e-mail]").fill("bruger@kliniknavn.dk");
	await page.getByPlaceholder("••••••••••••").fill("not-a-real-hash");
	await page.getByText("Log ind →").click();
	await page.getByText("Test Testesen").click();
	const created = page.waitForResponse(
		(r) =>
			r.request().method() === "POST" &&
			r.url().endsWith("/api/patients/1/journal-notes"),
	);
	await page.getByRole("button", { name: "Ny notering" }).click();
	const noteId: number = (await (await created).json()).id;

	await page
		.getByRole("textbox", { name: "Skriv patientens beskrivelse..." })
		.fill("Ømhed ved storetåen.");
	// Step 1 saves 800 ms after typing stops and drops the text if left sooner.
	await expect(page.getByText(/^Gemt automatisk/)).toBeVisible();
	await page.getByText("Fortsæt til billeder →").click();
	await page.getByText("Fortsæt til annotering →").click();

	await page.getByText("Revne / fissur").click();
	await page.getByTestId("annotation-canvas").click();
	await expect(page.getByText("1 fund markeret")).toBeVisible();
	await page.getByText("Fortsæt til beskrivelse →").click();

	await page.getByTestId("finding-placement").fill("Højre fodryg");
	await page.getByTestId("finding-objective").fill("Lille revne.");
	await page.getByTestId("finding-plan").fill("Fed creme.");
	await page.getByText("Gem fund").click();
	await page.getByText("Fortsæt til journaltekst →").click();

	await expect(page.getByTestId("note-text-subjective")).toHaveValue(
		"Ømhed ved storetåen.",
	);
	await expect(page.getByTestId("note-text-objective")).toHaveValue(
		/• Revne \/ fissur, Højre fodryg: Lille revne\./,
	);
	await expect(page.getByTestId("note-text-treatmentPlan")).toHaveValue(
		/• Revne \/ fissur: Fed creme\./,
	);

	const deleted = page.waitForResponse(
		(r) =>
			r.request().method() === "DELETE" &&
			r.url().endsWith(`/api/journal-notes/${noteId}`),
	);
	await page.getByText("Slet kladde").click();
	expect((await deleted).status()).toBe(204);
	await expect(page.getByRole("button", { name: "Ny notering" })).toBeVisible();
});
