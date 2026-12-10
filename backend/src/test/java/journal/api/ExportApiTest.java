package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import journal.TestImages;
import journal.TestcontainersConfiguration;
import journal.repository.UserRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Exports patient 1 from the dev seed through MockMvc. The seed's signature file does not exist, so
 * each test first registers consent again with a real PNG; the rollback deletes it afterwards.
 * The close-ups 301-1, 301-2 and 302-1 exist in dev-storage.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ExportApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserRepository users;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	@BeforeEach
	void signConsent() throws Exception {
		String consent = """
				{"language": "da", "data": {"person": {"firstName": "Test", "lastName": "Testesen"}}}
				""";
		mvc.perform(multipart("/api/patients/1/consentRegistration")
						.file(new MockMultipartFile("signature", "signature.png", "image/png", TestImages.png()))
						.param("consent", consent)
						.session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isNoContent());
	}

	private ResultActions export(String json) throws Exception {
		return mvc.perform(post("/api/patients/1/personalData")
				.session(TestSessions.clinicAdmin(users))
				.contentType(MediaType.APPLICATION_JSON)
				.content(json));
	}

	private static List<String> zipEntries(byte[] zip) throws Exception {
		List<String> names = new ArrayList<>();
		try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zip))) {
			for (ZipEntry e = in.getNextEntry(); e != null; e = in.getNextEntry()) {
				names.add(e.getName());
			}
		}
		return names;
	}

	private static byte[] zipEntry(byte[] zip, String name) throws Exception {
		try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zip))) {
			for (ZipEntry e = in.getNextEntry(); e != null; e = in.getNextEntry()) {
				if (e.getName().equals(name)) {
					return in.readAllBytes();
				}
			}
		}
		throw new AssertionError(name + " is not in the ZIP");
	}

	private static String text(byte[] pdf) throws Exception {
		try (PDDocument document = Loader.loadPDF(pdf)) {
			return new PDFTextStripper().getText(document);
		}
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: The ZIP is "PDF + Billeder" as in the design: the same PDF as the PDF format, plus the
	 * original images of the chosen parts, so the patient gets them in full quality.
	 *
	 * <p>Exports master data, images and consent as ZIP. Expects {@code persondata.pdf} first with the
	 * patient's name and health entry, the seed's three close-ups, and the signature under {@code
	 * consents/}, with no file twice.
	 */
	@Test
	void zipContainsPdfAndImages() throws Exception {
		byte[] zip = export("""
						{"contents": ["masterAndHealthData", "imagesAndFindings", "consent"], "format": "zip"}
						""")
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Type", "application/zip"))
				.andExpect(header().string("Content-Disposition", containsString("persondata-1-")))
				.andReturn()
				.getResponse()
				.getContentAsByteArray();

		assertThat(zipEntries(zip))
				.startsWith("persondata.pdf")
				.contains("closeups/301-1.jpg", "closeups/301-2.jpg", "closeups/302-1.jpg")
				.anyMatch(e -> e.startsWith("consents/") && e.endsWith(".png"))
				.doesNotHaveDuplicates();
		assertThat(text(zipEntry(zip, "persondata.pdf"))).contains("Testesen", "Bistik", "Fund og billeder");
	}

	/**
	 * Purpose: Only the chosen parts are exported, so the ZIP has no images when "Billeder og fund"
	 * and "Samtykke" are not chosen.
	 *
	 * <p>Exports only master data as ZIP. Expects {@code persondata.pdf} and nothing else.
	 */
	@Test
	void zipWithoutImagesHoldsOnlyThePdf() throws Exception {
		byte[] zip =
				export("""
						{"contents": ["masterAndHealthData"], "format": "zip"}
						""").andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();

		assertThat(zipEntries(zip)).containsExactly("persondata.pdf");
	}

	/**
	 * Purpose: The PDF can be read by a person: it contains the patient's data as text, with the
	 * app's headings in the consent language.
	 *
	 * <p>Exports all parts as PDF for a patient who consented in Danish. Expects the name, a health
	 * entry and the Danish headings from {@code da.json} in the extracted text.
	 */
	@Test
	void pdfContainsReadableText() throws Exception {
		byte[] pdf = export("""
						{"contents": ["masterAndHealthData", "journalNotes", "imagesAndFindings", "consent"],
						"format": "pdf"}
						""")
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Type", "application/pdf"))
				.andReturn()
				.getResponse()
				.getContentAsByteArray();

		assertThat(text(pdf)).contains("Testesen", "Bistik", "Journalnotater", "Fund og billeder", "Samtykke");
	}

	/**
	 * Purpose: Dates in the PDF are written as in the app, e.g. 02.08.2026, not as ISO dates.
	 *
	 * <p>Exports all parts as PDF. Expects today's date as the export date and no ISO date anywhere
	 * in the extracted text.
	 */
	@Test
	void pdfWritesDatesAsInTheApp() throws Exception {
		byte[] pdf = export("""
						{"contents": ["masterAndHealthData", "journalNotes", "imagesAndFindings", "consent"],
						"format": "pdf"}
						""")
				.andExpect(status().isOk())
				.andReturn()
				.getResponse()
				.getContentAsByteArray();

		String today = LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"));
		assertThat(text(pdf)).contains("Udtrukket: " + today).doesNotContainPattern("\\d{4}-\\d{2}-\\d{2}");
	}

	/**
	 * Purpose: An export without content or with an unknown format is answered with 400, so the app
	 * can show that the choice was wrong.
	 *
	 * <p>Sends an empty list of parts, and the format {@code docx}. Both are answered with 400 by the
	 * {@link IllegalArgumentException} from {@code PersonalDataExport} and {@code Names.parse}.
	 */
	@Test
	void invalidExportIsRejected() throws Exception {
		export("""
						{"contents": [], "format": "zip"}
						""").andExpect(status().isBadRequest());
		export("""
						{"contents": ["consent"], "format": "docx"}
						""").andExpect(status().isBadRequest());
	}
}
