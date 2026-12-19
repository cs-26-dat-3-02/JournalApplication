package journal.function;

import java.util.ArrayList;
import java.util.List;
import journal.model.FileReference;
import journal.model.Language;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.model.organisation.Clinic;
import journal.model.organisation.HealthEntryData;
import journal.model.organisation.Patient;
import journal.model.organisation.PatientData;
import journal.model.organisation.PatientFilter;
import journal.model.organisation.PatientOverview;
import journal.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import util.Sanitize;

/** The application functions for patients. */
@Service
public class PatientAdministration {

	private final PatientRepository patientRepository;
	private final FileStorage fileStorage;

	public PatientAdministration(PatientRepository patientRepository, FileStorage fileStorage) {
		this.patientRepository = patientRepository;
		this.fileStorage = fileStorage;
	}

	/**
	 * Creates a patient without consent, with only what "Opret patient" asks for.
	 *
	 * <p>The text is trimmed and checked with {@link Sanitize}. The id is set by the database when
	 * the patient is saved.
	 *
	 * @param clinic the clinic the patient belongs to
	 * @param firstName the first name
	 * @param lastName the last name
	 * @param phone the phone number the clinic contacts the patient on
	 * @param description a short note on why the patient came; {@code null} is stored as empty
	 * @return the saved patient, pending consent
	 * @throws IllegalArgumentException if a name or the phone is missing or not valid
	 */
	@Transactional
	public Patient createPatient(Clinic clinic, String firstName, String lastName, String phone, String description) {
		firstName = Sanitize.emptyToNull(firstName);
		lastName = Sanitize.emptyToNull(lastName);
		phone = Sanitize.emptyToNull(phone);
		if (firstName == null || lastName == null || phone == null) {
			throw new IllegalArgumentException("A patient needs a first name, a last name and a phone number");
		}
		String text = description == null ? "" : description;
		if (!Sanitize.sanitizeName(firstName)
				|| !Sanitize.sanitizeName(lastName)
				|| !Sanitize.sanitizePhone(phone)
				|| !Sanitize.sanitizeBigtext(text)) {
			throw new IllegalArgumentException("Name, phone or description does not comply with sanitization");
		}
		return patientRepository.save(new Patient(clinic, firstName, lastName, phone, text));
	}

	/**
	 * Saves the patient's signature and the master data given with the consent, and makes the
	 * patient active.
	 *
	 * <p>The signature is saved as a file and the patient stores a reference to it. A signature from
	 * an earlier consent is deleted when the transaction commits.
	 *
	 * @param patient the patient who consents
	 * @param signature the signature drawn on the tablet, as a PNG or JPEG image
	 * @param language the language the consent was shown in; the data export uses it too
	 * @param wording the signed wording, or null for a client that did not send a copy
	 * @param data optional master data from the consent form
	 * @throws IllegalArgumentException if the language is missing, provided data lacks person details, or the signature is not an image
	 */
	@Transactional
	public void registerConsent(
			Patient patient, byte[] signature, Language language, String wording, PatientData data) {
		if (language == null || (data != null && data.person() == null)) {
			throw new IllegalArgumentException("A consent needs a language and valid patient data when provided");
		}
		if (wording != null && wording.isBlank()) {
			throw new IllegalArgumentException("The consent wording cannot be blank");
		}
		PatientData cleanData = data == null ? null : sanitizeAndTrim(data);
		FileReference previous = patient.getConsentSignature();
		patient.registerConsent(fileStorage.saveImage("consents", signature), language, wording, cleanData);
		if (previous != null) {
			fileStorage.delete(previous);
		}
	}

	@Transactional
	public void updateMasterData(Patient patient, PatientData data) {
		patient.updateMasterData(sanitizeAndTrim(data));
	}

	private static PatientData sanitizeAndTrim(PatientData data) {
		if (!Sanitize.sanitizePatientData(data)) {
			throw new IllegalArgumentException("PatientData does not comply with sanitization");
		}
		return new PatientData(
				data.person(),
				data.occupation() != null ? data.occupation().trim() : null,
				data.naturalRemedies() != null ? data.naturalRemedies().trim() : null,
				data.other() != null ? data.other().trim() : null);
	}

	@Transactional
	public void updatePatientHealthData(Patient patient, List<HealthEntryData> entries) {
		for (HealthEntryData entry : entries) {
			if (entry.category() == null || entry.name() == null || entry.name().isBlank()) {
				throw new IllegalArgumentException("A health entry needs a category and a name");
			}
		}
		patient.updateHealthData(entries);
	}

	@Transactional(readOnly = true)
	public List<Patient> searchPatient(Clinic clinic, String query, PatientFilter filter) {
		String needle = query == null ? "" : query.trim().toLowerCase();
		// Phone numbers are stored as typed, with or without spaces, so they are compared without.
		String phoneNeedle = needle.replace(" ", "");
		PatientFilter effectiveFilter = filter == null ? PatientFilter.ALL : filter;
		return patientRepository.findByClinicIdOrderByIdDesc(clinic.getId()).stream()
				.filter(p -> {
					if (needle.isEmpty()) return true;
					String fullName = ((p.getFirstName() != null ? p.getFirstName() : "")
									+ " "
									+ (p.getLastName() != null ? p.getLastName() : ""))
							.toLowerCase();
					String phone = p.getPhone() != null ? p.getPhone().replace(" ", "") : "";
					String email = p.getEmail() != null ? p.getEmail().toLowerCase() : "";
					return fullName.contains(needle) || phone.contains(phoneNeedle) || email.contains(needle);
				})
				.filter(p -> effectiveFilter != PatientFilter.WITH_ACTIVE_FINDINGS
						|| p.getFeet().stream()
								.flatMap(f -> f.getFindings().stream())
								.anyMatch(finding -> finding.getState() == Finding.State.ACTIVE))
				.toList();
	}

	@Transactional(readOnly = true)
	public PatientOverview getPatientOverview(Patient patient) {
		return patient.getOverview();
	}

	/**
	 * Withdraws the patient's consent by deleting the patient permanently, as the design's "Træk
	 * samtykke tilbage" says.
	 *
	 * <p>Master data, health data, journal notes and findings are deleted by the database, and the
	 * images and signature from storage once the transaction commits. The file references are
	 * collected first, since they are gone from the database after the delete.
	 *
	 * @param patient the patient who withdraws consent
	 */
	@Transactional
	public void withdrawConsent(Patient patient) {
		List<FileReference> files = new ArrayList<>();
		if (patient.getConsentSignature() != null) {
			files.add(patient.getConsentSignature());
		}
		for (Foot foot : patient.getFeet()) {
			for (Finding finding : foot.getFindings()) {
				for (FindingRegistration registration : finding.getHistory()) {
					registration.getCloseUps().forEach(c -> files.add(c.getFile()));
				}
			}
		}
		for (JournalNote note : patient.getJournalHistory()) {
			for (OverviewImage image : note.getOverviewImages()) {
				if (image.getPhoto() != null) {
					files.add(image.getPhoto());
				}
			}
		}
		patientRepository.deletePermanently(patient.getId());
		files.forEach(fileStorage::delete);
	}

	@Transactional
	public void deletePatient(Patient patient, boolean requestedByPatient) {
		// Before the retention period ends, data may only be erased at the patient's own request;
		// otherwise the clinic is still obliged to keep the journal.
		if (!requestedByPatient) {
			throw new IllegalArgumentException("Deletion must be requested by the patient");
		}
		withdrawConsent(patient);
	}
}
