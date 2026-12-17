package journal.api.export;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import journal.TestImages;
import journal.api.export.PersonalDataExport.ExportFile;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.function.FileStorage;
import journal.model.FileReference;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.Patient;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ExportFormatStrategyTest {

	@TempDir
	private Path storageDir;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static List<String> zipEntries(byte[] zip) throws Exception {
		List<String> names = new ArrayList<>();
		try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zip))) {
			for (ZipEntry e = in.getNextEntry(); e != null; e = in.getNextEntry()) {
				names.add(e.getName());
			}
		}
		return names;
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: PdfExportStrategy wraps the rendered PDF bytes with the .pdf extension and PDF MIME
	 * type, so browser downloads open directly as a PDF.
	 *
	 * <p>Exports dummy PDF bytes under base name "persondata-1-2026-12-11" and verifies format,
	 * filename, content type and unmodified bytes.
	 */
	@Test
	void pdfStrategyReturnsPdfFile() {
		PdfExportStrategy strategy = new PdfExportStrategy();
		byte[] pdf = new byte[] {1, 2, 3};
		Patient patient = new Patient(new Clinic("K", null, null, 5), "Anna", "Testesen", "12345678", "");

		ExportFile file = strategy.export("persondata-1-2026-12-11", pdf, patient, Set.of(ExportContent.CONSENT));

		assertThat(strategy.format()).isEqualTo(ExportFormat.PDF);
		assertThat(file.name()).isEqualTo("persondata-1-2026-12-11.pdf");
		assertThat(file.contentType()).isEqualTo("application/pdf");
		assertThat(file.content()).isEqualTo(pdf);
	}

	/**
	 * Purpose: ZipExportStrategy packages persondata.pdf together with the original stored files for
	 * the selected sections, so patients receive full-resolution copies of their images.
	 *
	 * <p>Stores a PNG signature in a temporary FileStorage and exports CONSENT as ZIP. Expects a
	 * .zip file containing persondata.pdf followed by the saved signature path.
	 */
	@Test
	void zipStrategyBundlesPdfAndStoredSignature() throws Exception {
		FileStorage storage = new FileStorage(storageDir);
		FileReference signature = storage.saveImage("consents", TestImages.png());
		Patient patient = new Patient(new Clinic("K", null, null, 5), "Anna", "Testesen", "12345678", "");
		patient.registerConsent(signature, Language.DA, "Samtykketekst", null);
		ZipExportStrategy strategy = new ZipExportStrategy(storage);

		ExportFile file = strategy.export(
				"persondata-1-2026-12-11", new byte[] {1, 2, 3}, patient, Set.of(ExportContent.CONSENT));

		assertThat(strategy.format()).isEqualTo(ExportFormat.ZIP);
		assertThat(file.name()).isEqualTo("persondata-1-2026-12-11.zip");
		assertThat(file.contentType()).isEqualTo("application/zip");
		assertThat(zipEntries(file.content())).containsExactly("persondata.pdf", signature.path());
	}

	/**
	 * Purpose: PersonalDataExport rejects duplicate strategy registrations for the same format, so
	 * misconfigured Spring beans fail immediately on startup instead of silently shadowing one
	 * another.
	 *
	 * <p>Constructs PersonalDataExport with two PdfExportStrategy instances and expects
	 * IllegalStateException.
	 */
	@Test
	void rejectsDuplicateStrategyForSameFormat() {
		FileStorage storage = new FileStorage(storageDir);
		List<ExportFormatStrategy> duplicate = List.of(new PdfExportStrategy(), new PdfExportStrategy());

		assertThatThrownBy(() -> new PersonalDataExport(storage, null, duplicate))
				.isInstanceOf(IllegalStateException.class);
	}
}
