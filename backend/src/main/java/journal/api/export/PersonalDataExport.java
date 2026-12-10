package journal.api.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import journal.api.json.Names;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.function.FileStorage;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.foot.CloseUpImage;
import journal.model.foot.OverviewImage;
import journal.model.journal.Correction;
import journal.model.journal.JournalNote;
import journal.model.organisation.HealthEntry;
import journal.model.organisation.Patient;
import org.springframework.stereotype.Component;

/**
 * Builds the file a patient gets when they ask for their data, as in the design's "Eksportér
 * persondata": a PDF a person can read, or a ZIP with that PDF and the original images. Only the
 * chosen parts are included, in the language the patient gave consent in.
 */
@Component
public class PersonalDataExport {

	/**
	 * The finished export, ready to send as a download.
	 *
	 * @param name the file name to suggest, e.g. {@code persondata-1-2026-12-07.pdf}
	 * @param contentType {@code application/pdf} or {@code application/zip}
	 * @param content the file's bytes
	 */
	public record ExportFile(String name, String contentType, byte[] content) {}

	private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd.MM.yyyy");

	private final FileStorage files;
	private final Texts texts;

	public PersonalDataExport(FileStorage files, Texts texts) {
		this.files = files;
		this.texts = texts;
	}

	/**
	 * Builds the export of the chosen parts of the patient's data.
	 *
	 * <p>The PDF is written in the patient's consent language, or Danish if the patient has not
	 * consented. Images that are missing in storage are left out of the ZIP and noted in the PDF.
	 *
	 * @param patient the patient whose data is exported
	 * @param contents the parts to include
	 * @param format a PDF, or a ZIP with the PDF and the original images
	 * @return the file with its name and content type
	 * @throws IllegalArgumentException if no content is chosen
	 */
	public ExportFile export(Patient patient, Set<ExportContent> contents, ExportFormat format) {
		if (contents.isEmpty()) {
			throw new IllegalArgumentException("Choose at least one part to export");
		}
		Language language = patient.getConsentLanguage() == null ? Language.DA : patient.getConsentLanguage();
		String name = "persondata-" + patient.getId() + "-" + LocalDate.now();
		try {
			byte[] pdf = new Document(patient, language).write(contents);
			return switch (format) {
				case PDF -> new ExportFile(name + ".pdf", "application/pdf", pdf);
				case ZIP -> new ExportFile(name + ".zip", "application/zip", zip(pdf, images(patient, contents)));
			};
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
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

	/**
	 * The PDF for one patient, with the app's texts in one language. A class of its own so the
	 * sections do not have to pass the patient and language around.
	 */
	private final class Document {

		private final Patient p;
		private final Language language;

		Document(Patient patient, Language language) {
			this.p = patient;
			this.language = language;
		}

		byte[] write(Set<ExportContent> contents) throws IOException {
			try (PdfWriter pdf = new PdfWriter()) {
				pdf.title(t("export.title", Map.of("name", name(p.getFirstName(), p.getLastName()))));
				pdf.field(t("export.created"), date(LocalDate.now()));
				if (contents.contains(ExportContent.MASTER_AND_HEALTH_DATA)) {
					masterData(pdf);
				}
				if (contents.contains(ExportContent.JOURNAL_NOTES)) {
					journalNotes(pdf);
				}
				if (contents.contains(ExportContent.IMAGES_AND_FINDINGS)) {
					findings(pdf);
				}
				if (contents.contains(ExportContent.CONSENT)) {
					consent(pdf);
				}
				return pdf.finish();
			}
		}

		private void masterData(PdfWriter pdf) throws IOException {
			pdf.heading(t("export.masterData"));
			pdf.field(t("export.firstName"), p.getFirstName());
			pdf.field(t("export.lastName"), p.getLastName());
			pdf.field(t("export.phone"), p.getPhone());
			pdf.field(t("export.email"), p.getEmail());
			pdf.field(t("export.address"), p.getAddress());
			pdf.field(t("export.dateOfBirth"), date(p.getDateOfBirth()));
			pdf.field(t("export.status"), t("export.state." + Names.of(p.getState())));
			pdf.field(t("export.createdDate"), date(p.getCreatedDate()));
			pdf.field(t("export.shortDescription"), p.getShortDescription());
			pdf.field(t("export.occupation"), p.getOccupation());
			pdf.field(t("export.naturalRemedies"), p.getNaturalRemedies());
			pdf.field(t("export.other"), p.getOther());

			pdf.subheading(t("export.healthData"));
			if (p.getHealthEntries().isEmpty()) {
				pdf.paragraph(t("export.none"));
			}
			for (HealthEntry e : p.getHealthEntries()) {
				String entry = t("export.category." + Names.of(e.getCategory())) + ": " + e.getName()
						+ (e.isImportant() ? " " + t("export.important") : "");
				pdf.paragraph(text(e.getDescription()).isBlank() ? entry : entry + " – " + e.getDescription());
			}
		}

		private void journalNotes(PdfWriter pdf) throws IOException {
			pdf.heading(t("export.journalNotes"));
			if (p.getJournalHistory().isEmpty()) {
				pdf.paragraph(t("export.none"));
			}
			for (JournalNote n : p.getJournalHistory()) {
				pdf.subheading(t("noteTitle." + Names.of(n.title())) + ", " + date(n.getCreatedDate())
						+ (n.isDraft() ? " " + t("export.draft") : ""));
				pdf.field(
						t("export.author"),
						name(n.getAuthor().getFirstName(), n.getAuthor().getLastName()));
				for (JournalField field : JournalField.values()) {
					pdf.field(t(field), n.getText(field));
				}
				for (Correction c : n.getCorrections()) {
					pdf.field(
							t(
									"export.corrected",
									Map.of("date", date(c.getTimestamp().toLocalDate()), "field", t(c.getField()))),
							c.getPreviousText());
				}
			}
		}

		private void findings(PdfWriter pdf) throws IOException {
			pdf.heading(t("export.findings"));
			List<Finding> findings = PersonalDataExport.findings(p);
			if (findings.isEmpty()) {
				pdf.paragraph(t("export.none"));
			}
			for (Finding f : findings) {
				pdf.subheading(f.getSymbolType().getName() + ", "
						+ t("side." + Names.of(f.getFoot().getSide())) + ", " + t("view." + Names.of(f.getView())));
				pdf.field(t("export.placement"), f.getPlacement());
				pdf.field(t("export.status"), t("findingState." + Names.of(f.getState())));
				for (FindingRegistration r : f.getHistory()) {
					pdf.paragraph(date(r.getDate()) + ": " + t("registration.history." + Names.of(r.getType())));
					pdf.field(t(JournalField.OBJECTIVE), r.getObjective());
					pdf.field(t(JournalField.TREATMENT_PLAN), r.getTreatmentPlan());
					for (CloseUpImage closeUp : r.getCloseUps()) {
						image(pdf, closeUp.getFile());
					}
				}
			}
			if (!overviewImages(p).isEmpty()) {
				pdf.subheading(t("export.overviewImages"));
			}
			for (JournalNote n : p.getJournalHistory()) {
				for (OverviewImage i : n.getOverviewImages()) {
					if (i.getPhoto() != null) {
						pdf.paragraph(date(n.getCreatedDate()) + ", "
								+ t("side." + Names.of(i.getFoot().getSide())) + ", "
								+ t("view." + Names.of(i.getView())));
						image(pdf, i.getPhoto());
					}
				}
			}
		}

		private void consent(PdfWriter pdf) throws IOException {
			pdf.heading(t("export.consent"));
			if (p.getConsentDate() == null) {
				pdf.paragraph(t("export.noConsent"));
				return;
			}
			pdf.field(t("export.consentGiven"), date(p.getConsentDate()));
			pdf.field(t("export.language"), t("export.language." + Names.of(p.getConsentLanguage())));
			if (p.getConsentSignature() != null) {
				pdf.paragraph(t("export.signature") + ":");
				image(pdf, p.getConsentSignature());
			}
		}

		private void image(PdfWriter pdf, FileReference file) throws IOException {
			Optional<byte[]> content = files.read(file);
			if (content.isEmpty()) {
				pdf.paragraph(t("export.imageMissing", Map.of("file", file.path())));
			} else if (!pdf.image(content.get(), file.path())) {
				pdf.paragraph(t("export.imageUnreadable", Map.of("file", file.path())));
			}
		}

		private String t(JournalField field) {
			return t("journalField." + Names.of(field));
		}

		private String t(String key) {
			return texts.get(language, key);
		}

		private String t(String key, Map<String, ?> params) {
			return texts.get(language, key, params);
		}
	}

	private static String name(String firstName, String lastName) {
		return firstName + (text(lastName).isBlank() ? "" : " " + lastName);
	}

	// The app shows dates as 02.08.2026 in every language, so the export does the same.
	private static String date(LocalDate date) {
		return date == null ? null : date.format(DATE);
	}

	private static String text(String text) {
		return text == null ? "" : text;
	}
}
