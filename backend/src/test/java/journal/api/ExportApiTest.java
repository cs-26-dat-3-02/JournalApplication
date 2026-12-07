package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import journal.TestImages;
import journal.TestcontainersConfiguration;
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
						.param("consent", consent))
				.andExpect(status().isNoContent());
	}

	private ResultActions export(String json) throws Exception {
		return mvc.perform(post("/api/patients/1/personalData")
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
	 * Purpose: The ZIP holds the same PDF as the PDF format, and the images and signature of the
	 * chosen parts as files.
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

	/** Purpose: Images belong to "Billeder og fund", so the ZIP has none when only master data is chosen. */
	@Test
	void zipWithoutImagesHoldsOnlyThePdf() throws Exception {
		byte[] zip =
				export("""
						{"contents": ["masterAndHealthData"], "format": "zip"}
						""").andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();

		assertThat(zipEntries(zip)).containsExactly("persondata.pdf");
	}

	/** Purpose: The PDF can be read by a person: it contains the patient's data as text. */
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

	/** Purpose: An export without content or with an unknown format is answered with 400. */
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
