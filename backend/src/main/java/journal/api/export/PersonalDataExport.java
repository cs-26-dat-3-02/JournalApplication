package journal.api.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import journal.api.json.FindingJson;
import journal.api.json.FindingRegistrationJson;
import journal.api.json.HealthEntryJson;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.function.FileStorage;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.View;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.foot.CloseUpImage;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.Correction;
import journal.model.journal.JournalNote;
import journal.model.organisation.HealthEntry;
import journal.model.organisation.Patient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * Builds the file a patient gets when they ask for their data: a ZIP with JSON and the original
 * images, or a PDF a person can read. Only the chosen parts are included.
 *
 * <p>Lives in the API layer because the ZIP reuses the API's JSON records, so the export has the
 * same fields as the app.
 */
@Component
public class PersonalDataExport {

	/** The finished export, ready to send as a download. */
	public record ExportFile(String name, String contentType, byte[] content) {}

	record MasterData(
			String firstName,
			String lastName,
			String phone,
			String email,
			String address,
			LocalDate dateOfBirth,
			String state,
			LocalDate createdDate,
			String shortDescription,
			String occupation,
			String naturalRemedies,
			String other,
			List<HealthEntryJson> healthEntries) {

		static MasterData of(Patient p) {
			return new MasterData(
					p.getFirstName(),
					p.getLastName(),
					p.getPhone(),
					p.getEmail(),
					p.getAddress(),
					p.getDateOfBirth(),
					Names.of(p.getState()),
					p.getCreatedDate(),
					p.getShortDescription(),
					p.getOccupation(),
					p.getNaturalRemedies(),
					p.getOther(),
					p.getHealthEntries().stream().map(HealthEntryJson::of).toList());
		}
	}

	record FindingData(String foot, FindingJson finding, List<FindingRegistrationJson> history) {

		static FindingData of(Finding f) {
			return new FindingData(
					Names.of(f.getFoot().getSide()),
					FindingJson.of(f),
					f.getHistory().stream().map(FindingRegistrationJson::of).toList());
		}
	}

	record ConsentData(LocalDate date, String language, String signature) {

		static ConsentData of(Patient p) {
			FileReference signature = p.getConsentSignature();
			return new ConsentData(
					p.getConsentDate(), Names.of(p.getConsentLanguage()), signature == null ? null : signature.path());
		}
	}

	private final FileStorage files;
	private final JsonMapper json;

	public PersonalDataExport(FileStorage files, JsonMapper json) {
		this.files = files;
		this.json = json;
	}

	/**
	 * @throws IllegalArgumentException if no content is chosen
	 */
	public ExportFile export(Patient patient, Set<ExportContent> contents, ExportFormat format) {
		if (contents.isEmpty()) {
			throw new IllegalArgumentException("Choose at least one part to export");
		}
		String name = "persondata-" + patient.getId() + "-" + LocalDate.now();
		try {
			return switch (format) {
				case ZIP -> new ExportFile(name + ".zip", "application/zip", zip(patient, contents));
				case PDF -> new ExportFile(name + ".pdf", "application/pdf", pdf(patient, contents));
			};
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	// ---------------------------------------------------------------------------
	// ZIP
	// ---------------------------------------------------------------------------

	private byte[] zip(Patient patient, Set<ExportContent> contents) throws IOException {
		Set<FileReference> attached = new LinkedHashSet<>();
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		try (ZipOutputStream zip = new ZipOutputStream(out)) {
			if (contents.contains(ExportContent.MASTER_AND_HEALTH_DATA)) {
				entry(zip, "stamdata.json", json(MasterData.of(patient)));
			}
			if (contents.contains(ExportContent.JOURNAL_NOTES)) {
				List<JournalNoteJson> notes = patient.getJournalHistory().stream()
						.map(JournalNoteJson::of)
						.toList();
				entry(zip, "journalnotater.json", json(notes));
			}
			if (contents.contains(ExportContent.IMAGES_AND_FINDINGS)) {
				List<FindingData> findings =
						findings(patient).stream().map(FindingData::of).toList();
				entry(zip, "fund.json", json(findings));
				attached.addAll(images(patient));
			}
			if (contents.contains(ExportContent.CONSENT)) {
				entry(zip, "samtykke.json", json(ConsentData.of(patient)));
				if (patient.getConsentSignature() != null) {
					attached.add(patient.getConsentSignature());
				}
			}
			for (FileReference file : attached) {
				Optional<byte[]> content = files.read(file);
				if (content.isPresent()) {
					entry(zip, "filer/" + file.path(), content.get());
				}
			}
		}
		return out.toByteArray();
	}

	private byte[] json(Object value) {
		return json.writerWithDefaultPrettyPrinter().writeValueAsBytes(value);
	}

	private static void entry(ZipOutputStream zip, String name, byte[] content) throws IOException {
		zip.putNextEntry(new ZipEntry(name));
		zip.write(content);
		zip.closeEntry();
	}

	private static List<Finding> findings(Patient patient) {
		return patient.getFeet().stream().flatMap(f -> f.getFindings().stream()).toList();
	}

	/** The overview photos and close-ups, in the order they appear in the PDF. */
	private static List<FileReference> images(Patient patient) {
		List<FileReference> closeUps = findings(patient).stream()
				.flatMap(f -> f.getHistory().stream())
				.flatMap(r -> r.getCloseUps().stream())
				.map(CloseUpImage::getFile)
				.toList();
		List<FileReference> overviews =
				overviewImages(patient).stream().map(OverviewImage::getPhoto).toList();
		return Stream.concat(closeUps.stream(), overviews.stream()).toList();
	}

	private static List<OverviewImage> overviewImages(Patient patient) {
		return patient.getJournalHistory().stream()
				.flatMap(n -> n.getOverviewImages().stream())
				.filter(i -> i.getPhoto() != null)
				.toList();
	}

	// ---------------------------------------------------------------------------
	// PDF
	// ---------------------------------------------------------------------------

	private byte[] pdf(Patient patient, Set<ExportContent> contents) throws IOException {
		try (PdfWriter pdf = new PdfWriter()) {
			pdf.title("Persondata for " + patient.getFirstName() + " " + text(patient.getLastName()));
			pdf.field("Udtrukket", LocalDate.now());
			if (contents.contains(ExportContent.MASTER_AND_HEALTH_DATA)) {
				masterData(pdf, patient);
			}
			if (contents.contains(ExportContent.JOURNAL_NOTES)) {
				journalNotes(pdf, patient);
			}
			if (contents.contains(ExportContent.IMAGES_AND_FINDINGS)) {
				findings(pdf, patient);
			}
			if (contents.contains(ExportContent.CONSENT)) {
				consent(pdf, patient);
			}
			return pdf.finish();
		}
	}

	private static void masterData(PdfWriter pdf, Patient p) throws IOException {
		pdf.heading("Stamdata");
		pdf.field("Fornavn", p.getFirstName());
		pdf.field("Efternavn", p.getLastName());
		pdf.field("Telefon", p.getPhone());
		pdf.field("E-mail", p.getEmail());
		pdf.field("Adresse", p.getAddress());
		pdf.field("Fødselsdato", p.getDateOfBirth());
		pdf.field("Status", p.getState() == Patient.State.ACTIVE ? "Aktiv" : "Afventer samtykke");
		pdf.field("Oprettet", p.getCreatedDate());
		pdf.field("Kort beskrivelse", p.getShortDescription());
		pdf.field("Stilling", p.getOccupation());
		pdf.field("Naturlægemidler", p.getNaturalRemedies());
		pdf.field("Øvrigt", p.getOther());

		pdf.subheading("Sundhedsdata");
		if (p.getHealthEntries().isEmpty()) {
			pdf.paragraph("Ingen");
		}
		for (HealthEntry e : p.getHealthEntries()) {
			String entry = label(e.getCategory()) + ": " + e.getName() + (e.isImportant() ? " (vigtig)" : "");
			pdf.paragraph(text(e.getDescription()).isBlank() ? entry : entry + " – " + e.getDescription());
		}
	}

	private static void journalNotes(PdfWriter pdf, Patient p) throws IOException {
		pdf.heading("Journalnotater");
		if (p.getJournalHistory().isEmpty()) {
			pdf.paragraph("Ingen");
		}
		for (JournalNote n : p.getJournalHistory()) {
			String title = n.title() == JournalNote.Title.FIRST_CONSULTATION ? "Første konsultation" : "Opfølgning";
			pdf.subheading(title + ", " + n.getCreatedDate() + (n.isDraft() ? " (kladde)" : ""));
			pdf.field(
					"Behandler",
					n.getAuthor().getFirstName() + " " + text(n.getAuthor().getLastName()));
			for (JournalField field : JournalField.values()) {
				pdf.field(label(field), n.getText(field));
			}
			for (Correction c : n.getCorrections()) {
				pdf.field(
						"Rettet " + c.getTimestamp().toLocalDate() + " (" + label(c.getField()) + "), tidligere tekst",
						c.getPreviousText());
			}
		}
	}

	private void findings(PdfWriter pdf, Patient p) throws IOException {
		pdf.heading("Fund og billeder");
		if (findings(p).isEmpty()) {
			pdf.paragraph("Ingen fund");
		}
		for (Finding f : findings(p)) {
			pdf.subheading(
					f.getSymbolType().getName() + ", " + label(f.getFoot().getSide()) + " fod, " + label(f.getView()));
			pdf.field("Placering", f.getPlacement());
			pdf.field("Status", f.getState() == Finding.State.ACTIVE ? "Aktiv" : "Afsluttet");
			for (FindingRegistration r : f.getHistory()) {
				pdf.paragraph(r.getDate() + ": " + label(r.getType()));
				pdf.field("Objektivt", r.getObjective());
				pdf.field("Behandlingsplan", r.getTreatmentPlan());
				for (CloseUpImage closeUp : r.getCloseUps()) {
					image(pdf, closeUp.getFile());
				}
			}
		}
		if (!overviewImages(p).isEmpty()) {
			pdf.subheading("Oversigtsbilleder");
		}
		for (JournalNote n : p.getJournalHistory()) {
			for (OverviewImage i : n.getOverviewImages()) {
				if (i.getPhoto() != null) {
					pdf.paragraph(
							n.getCreatedDate() + ", " + label(i.getFoot().getSide()) + " fod, " + label(i.getView()));
					image(pdf, i.getPhoto());
				}
			}
		}
	}

	private void consent(PdfWriter pdf, Patient p) throws IOException {
		pdf.heading("Samtykke");
		if (p.getConsentDate() == null) {
			pdf.paragraph("Der er ikke givet samtykke.");
			return;
		}
		pdf.field("Givet", p.getConsentDate());
		pdf.field("Sprog", label(p.getConsentLanguage()));
		if (p.getConsentSignature() != null) {
			pdf.paragraph("Underskrift:");
			image(pdf, p.getConsentSignature());
		}
	}

	private void image(PdfWriter pdf, FileReference file) throws IOException {
		Optional<byte[]> content = files.read(file);
		if (content.isPresent()) {
			pdf.image(content.get(), file.path());
		} else {
			pdf.paragraph("[Billedet " + file.path() + " findes ikke]");
		}
	}

	private static String text(String text) {
		return text == null ? "" : text;
	}

	private static String label(HealthEntry.Category category) {
		return switch (category) {
			case ALLERGY -> "Allergi";
			case DIAGNOSIS -> "Diagnose";
			case MEDICATION -> "Medicin";
		};
	}

	private static String label(JournalField field) {
		return switch (field) {
			case SUBJECTIVE -> "Subjektivt";
			case OBJECTIVE -> "Objektivt";
			case TREATMENT_PLAN -> "Behandlingsplan";
		};
	}

	private static String label(Foot.Side side) {
		return switch (side) {
			case LEFT -> "Venstre";
			case RIGHT -> "Højre";
		};
	}

	private static String label(View view) {
		return switch (view) {
			case TOP -> "oversiden";
			case SOLE -> "sålen";
		};
	}

	private static String label(FindingRegistration.Type type) {
		return switch (type) {
			case FIRST -> "Registreret første gang";
			case CONTINUED -> "Set igen";
			case RESOLVED -> "Afsluttet";
			case RECURRED -> "Vendt tilbage";
		};
	}

	private static String label(Language language) {
		return switch (language) {
			case DA -> "Dansk";
			case EN -> "Engelsk";
			case DE -> "Tysk";
		};
	}
}
