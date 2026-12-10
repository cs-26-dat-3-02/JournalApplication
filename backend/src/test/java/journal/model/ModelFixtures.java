package journal.model;

import journal.model.finding.SymbolType;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.model.organisation.Clinic;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * Builds unsaved domain objects for unit tests of the model, without Spring or a database.
 *
 * <p>Entities whose constructor is only there for Hibernate are made as anonymous subclasses, the
 * same way Hibernate makes a lazy proxy of them.
 */
public final class ModelFixtures {

	private ModelFixtures() {}

	/** An active patient with a right and a left foot, so journal notes can be created for it. */
	public static Patient activePatient() {
		Patient patient = new Patient(new Clinic("Klinik", null, null, 5), "Test", "Testesen", null, null);
		patient.setState(Patient.State.ACTIVE);
		return patient;
	}

	public static FootCarePractitioner practitioner() {
		return new FootCarePractitioner() {};
	}

	public static SymbolType symbolType(String name) {
		SymbolType type = new SymbolType() {};
		ReflectionTestUtils.setField(type, "name", name);
		return type;
	}

	/** The note's overview image of the foot on {@code side}, seen from {@code view}. */
	public static OverviewImage image(JournalNote note, Foot.Side side, View view) {
		return note.getOverviewImages().stream()
				.filter(i -> i.getFoot().getSide() == side && i.getView() == view)
				.findFirst()
				.orElseThrow();
	}

	/** Gives an entity the id Postgres would have given it when it was saved. */
	public static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
