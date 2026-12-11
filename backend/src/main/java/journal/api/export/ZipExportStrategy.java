package journal.api.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import journal.api.export.PersonalDataExport.ExportFile;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.function.FileStorage;
import journal.model.FileReference;
import journal.model.finding.Finding;
import journal.model.foot.CloseUpImage;
import journal.model.foot.OverviewImage;
import journal.model.organisation.Patient;
import org.springframework.stereotype.Component;

/**
 * Export strategy that bundles the personal-data PDF together with the original stored image files
 * belonging to the selected export parts into a ZIP archive.
 */
@Component
public class ZipExportStrategy implements ExportFormatStrategy {

	private final FileStorage files;

	public ZipExportStrategy(FileStorage files) {
		this.files = files;
	}

	@Override
	public ExportFormat format() {
		return ExportFormat.ZIP;
	}

	@Override
	public ExportFile export(String baseName, byte[] pdf, Patient patient, Set<ExportContent> contents)
			throws IOException {
		return new ExportFile(baseName + ".zip", "application/zip", zip(pdf, images(patient, contents)));
	}

	private byte[] zip(byte[] pdf, Set<FileReference> images) throws IOException {
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		try (ZipOutputStream zip = new ZipOutputStream(out)) {
			entry(zip, "persondata.pdf", pdf);
			for (FileReference file : images) {
				Optional<byte[]> content = files.read(file);
				if (content.isPresent()) {
					entry(zip, file.path(), content.get());
				}
			}
		}
		return out.toByteArray();
	}

	private static void entry(ZipOutputStream zip, String name, byte[] content) throws IOException {
		zip.putNextEntry(new ZipEntry(name));
		zip.write(content);
		zip.closeEntry();
	}

	/**
	 * Finds the images that belong to the chosen parts, for the ZIP.
	 *
	 * @return the close-ups, overview photos and signature, in the order they appear in the PDF
	 */
	private static Set<FileReference> images(Patient patient, Set<ExportContent> contents) {
		Set<FileReference> images = new LinkedHashSet<>();
		if (contents.contains(ExportContent.IMAGES_AND_FINDINGS)) {
			findings(patient).stream()
					.flatMap(f -> f.getHistory().stream())
					.flatMap(r -> r.getCloseUps().stream())
					.map(CloseUpImage::getFile)
					.forEach(images::add);
			overviewImages(patient).stream().map(OverviewImage::getPhoto).forEach(images::add);
		}
		if (contents.contains(ExportContent.CONSENT) && patient.getConsentSignature() != null) {
			images.add(patient.getConsentSignature());
		}
		return images;
	}

	private static List<Finding> findings(Patient patient) {
		return patient.getFeet().stream().flatMap(f -> f.getFindings().stream()).toList();
	}

	private static List<OverviewImage> overviewImages(Patient patient) {
		return patient.getJournalHistory().stream()
				.flatMap(n -> n.getOverviewImages().stream())
				.filter(i -> i.getPhoto() != null)
				.toList();
	}
}
