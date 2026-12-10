import { expect, type Page, test } from "@playwright/test";

/**
 * Draws one line across the signature pad, from about 10% to 90% of its width,
 * and returns the boxes of the pad and the SVG so the test can check them.
 *
 * @param page - The Playwright page with the consent screen open.
 * @returns The bounding boxes of the pad and the SVG.
 */
async function drawSignature(page: Page) {
	const pad = page.getByTestId("signature-pad");
	await pad.scrollIntoViewIfNeeded();
	await expect(pad).toBeVisible();

	const padBox = await pad.boundingBox();
	const svgBox = await pad.locator("svg").boundingBox();
	if (!padBox || !svgBox) {
		throw new Error("Signature pad or SVG overlay has no bounding box");
	}

	const startX = padBox.x + padBox.width * 0.1;
	const endX = padBox.x + padBox.width * 0.9;
	const midY = padBox.y + padBox.height * 0.5;

	await page.mouse.move(startX, midY - 20);
	await page.mouse.down();
	const steps = 16;
	for (let i = 1; i <= steps; i++) {
		const x = startX + ((endX - startX) * i) / steps;
		const y = midY + (i % 2 === 0 ? -25 : 25);
		await page.mouse.move(x, y);
	}
	await page.mouse.up();

	return { pad, padBox, svgBox };
}

test.describe("ConsentScreen", () => {
	test("switches language, toggles larger text, and expands full consent text", async ({
		page,
	}) => {
		await page.goto("/?screen=consent");

		const heading = page.getByRole("heading", {
			name: "Må vi gemme dine oplysninger?",
		});
		await expect(heading).toBeVisible();
		await expect(page.getByText("Låst tilstand")).toBeVisible();

		// Switch to English and German, then back to Danish
		await page.getByRole("tab", { name: "EN" }).click();
		await expect(
			page.getByRole("heading", { name: "May we store your information?" }),
		).toBeVisible();
		await expect(page.getByText("Locked mode")).toBeVisible();

		await page.getByRole("tab", { name: "DE" }).click();
		await expect(
			page.getByRole("heading", {
				name: "Dürfen wir Ihre Daten speichern?",
			}),
		).toBeVisible();
		await expect(page.getByText("Gesperrter Modus")).toBeVisible();

		await page.getByRole("tab", { name: "DA" }).click();
		await expect(heading).toBeVisible();

		// Toggle "Aa Større tekst" and verify font size grows
		const baseFontSize = await heading.evaluate((el) =>
			Number.parseFloat(getComputedStyle(el).fontSize),
		);
		await page.getByRole("button", { name: "Aa Større tekst" }).click();
		await expect(
			page.getByRole("button", { name: "Aa Normal tekst" }),
		).toBeVisible();
		const largerFontSize = await heading.evaluate((el) =>
			Number.parseFloat(getComputedStyle(el).fontSize),
		);
		expect(largerFontSize).toBeGreaterThan(baseFontSize);

		// Expand and collapse the full legal consent text
		await page
			.getByRole("button", { name: "Læs hele samtykketeksten" })
			.click();
		const fullLegalCopy = page.getByText("Kliniknavn er dataansvarlig.");
		await expect(fullLegalCopy).toBeVisible();
		await page
			.getByRole("button", { name: "Skjul hele samtykketeksten" })
			.click();
		await expect(fullLegalCopy).toBeHidden();
	});

	test("draws across the full signature pad width without clipping and clears on Skriv igen", async ({
		page,
	}) => {
		await page.goto("/?screen=consent");

		const acceptBtn = page.getByRole("button", {
			name: "Ja, jeg giver samtykke",
		});
		await expect(acceptBtn).toHaveAttribute("aria-disabled", "true");

		const { pad, padBox, svgBox } = await drawSignature(page);

		// Regression guard: <Svg> must fill the pad (not default to 300×150 on web)
		expect(svgBox.width).toBeGreaterThanOrEqual(padBox.width - 10);
		expect(svgBox.height).toBeGreaterThanOrEqual(padBox.height - 10);

		const strokePath = pad.locator("svg path");
		await expect(strokePath).toHaveCount(1);
		const strokeWidth = await strokePath.evaluate(
			(el) => el.getBoundingClientRect().width,
		);
		expect(strokeWidth).toBeGreaterThan(padBox.width * 0.7);

		// Accept button unlocks once a signature is present
		await expect(acceptBtn).not.toHaveAttribute("aria-disabled", "true");

		// Clearing resets the pad and disables accept again
		await page.getByRole("button", { name: "Skriv igen" }).click();
		await expect(strokePath).toHaveCount(0);
		await expect(acceptBtn).toHaveAttribute("aria-disabled", "true");
	});

	test("saves the signed language and wording after a language change", async ({
		page,
	}) => {
		const registrationUrl = "**/api/patients/1/consentRegistration";
		await page.route(registrationUrl, (route) =>
			route.fulfill({
				status: 204,
				headers: {
					"access-control-allow-credentials": "true",
					"access-control-allow-origin": new URL(page.url()).origin,
				},
			}),
		);
		await page.goto("/?screen=consent&patientId=1");
		const { pad } = await drawSignature(page);

		await page.getByRole("tab", { name: "EN" }).click();
		const accept = page.getByRole("button", { name: "Yes, I give my consent" });
		await expect(accept).toBeDisabled();
		await expect(pad.locator("svg path")).toHaveCount(0);

		const heading = page.getByRole("heading", {
			name: "May we store your information?",
		});
		const retention = page.getByText(
			"Your information is automatically deleted 5 years after your last visit.",
		);
		await page
			.getByRole("button", { name: "Read the full consent text" })
			.click();
		const fullText = page.getByText("Kliniknavn is the data controller.", {
			exact: false,
		});
		await expect(fullText).toBeVisible();
		const expectedText = await Promise.all([
			heading.innerText(),
			retention.innerText(),
			fullText.innerText(),
		]);

		await drawSignature(page);
		const pending = page.waitForRequest(registrationUrl);
		await accept.click();

		const request = await pending;
		const body = request.postDataBuffer();
		const contentType = await request.headerValue("content-type");
		if (!body || !contentType)
			throw new Error("Missing multipart consent request");
		const form = await new Response(new Uint8Array(body), {
			headers: { "content-type": contentType },
		}).formData();
		// The Node test runner supports FormData.get, which React Native's types omit.
		const formData = form as typeof form & { get(name: string): unknown };
		const payload = formData.get("consent");
		if (typeof payload !== "string") throw new Error("Missing consent JSON");
		const { language, wording } = JSON.parse(payload);
		expect(language).toBe("en");
		for (const text of expectedText) {
			expect(wording).toContain(text);
		}
		await expect(
			page.getByRole("heading", { name: /Thank you/ }),
		).toBeVisible();
	});

	test("accepts consent after signing and validates practitioner unlock", async ({
		page,
	}) => {
		await page.goto("/?screen=consent");

		await drawSignature(page);
		await page.getByRole("button", { name: "Ja, jeg giver samtykke" }).click();

		await expect(
			page.getByRole("heading", { name: "Tak, Navn" }),
		).toBeVisible();
		await expect(
			page.getByText("Giv nu tabletten tilbage til din fodplejer."),
		).toBeVisible();

		// Empty password shows inline validation error
		await page.getByRole("button", { name: "Lås op" }).click();
		await expect(
			page.getByText("Indtast din adgangskode for at låse op."),
		).toBeVisible();

		// Valid password unlocks and resets preview screen
		await page.getByPlaceholder("Indtast adgangskode").fill("test1234");
		await page.getByRole("button", { name: "Lås op" }).click();
		await expect(
			page.getByRole("heading", { name: "Må vi gemme dine oplysninger?" }),
		).toBeVisible();
	});

	test("declines consent without signature and unlocks", async ({ page }) => {
		await page.goto("/?screen=consent");

		await page.getByRole("button", { name: "Nej tak" }).click();

		await expect(
			page.getByRole("heading", {
				name: "Du har valgt ikke at give samtykke",
			}),
		).toBeVisible();
		await expect(
			page.getByText("Det er helt i orden. Dine oplysninger bliver slettet."),
		).toBeVisible();

		await page.getByPlaceholder("Indtast adgangskode").fill("test1234");
		await page.getByRole("button", { name: "Lås op" }).click();
		await expect(
			page.getByRole("heading", { name: "Må vi gemme dine oplysninger?" }),
		).toBeVisible();
	});
});
