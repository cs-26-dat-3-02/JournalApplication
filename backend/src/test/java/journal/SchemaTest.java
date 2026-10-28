package journal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class SchemaTest {

	private static final List<String> PATIENT_TABLES = List.of(
			"patient",
			"health_entry",
			"log_entry",
			"foot",
			"journal_note",
			"correction",
			"overview_image",
			"finding",
			"finding_registration",
			"close_up_image");

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	void deletingPatientRemovesAllTheirData() {
		long clinic = insert("INSERT INTO clinic (name, retention_period, state) VALUES ('K', 'FIVE_YEARS', 'ACTIVE')");
		long fcp = insert(
				"INSERT INTO users (clinic_id, role, state, email, first_name, last_name,"
						+ " employment_state, employment_start, password_hash) VALUES (?, 'FCP', 'ACTIVE', 'a@b.dk', 'A', 'B',"
						+ " 'EMPLOYED', current_date, 'hash')",
				clinic);
		long patient = insert("INSERT INTO patient (clinic_id, state, first_name) VALUES (?, 'PENDING', 'P')", clinic);
		insert("INSERT INTO health_entry (patient_id, category, name) VALUES (?, 'ALLERGY', 'Latex')", patient);
		insert("INSERT INTO log_entry (patient_id, made_by_id, action) VALUES (?, ?, 'CREATED')", patient, fcp);
		long foot = insert("INSERT INTO foot (patient_id, side) VALUES (?, 'LEFT')", patient);
		long note =
				insert("INSERT INTO journal_note (patient_id, author_id, state) VALUES (?, ?, 'DRAFT')", patient, fcp);
		insert(
				"INSERT INTO correction (journal_note_id, made_by_id, field, previous_text)"
						+ " VALUES (?, ?, 'OBJECTIVE', 'old')",
				note,
				fcp);
		long image =
				insert("INSERT INTO overview_image (journal_note_id, foot_id, view) VALUES (?, ?, 'TOP')", note, foot);
		long symbol = insert("INSERT INTO symbol_type (name, category) VALUES ('Nedgroet negl', 'NAIL')");
		long finding = insert(
				"INSERT INTO finding (foot_id, symbol_type_id, state, view) VALUES (?, ?, 'ACTIVE', 'TOP')",
				foot,
				symbol);
		long registration = insert(
				"INSERT INTO finding_registration (finding_id, journal_note_id, marked_on_id, type, position_x,"
						+ " position_y) VALUES (?, ?, ?, 'FIRST', 0.4, 0.7)",
				finding,
				note,
				image);
		insert("INSERT INTO close_up_image (finding_registration_id, file_path) VALUES (?, 'x.jpg')", registration);

		jdbc.update("DELETE FROM patient WHERE id = ?", patient);

		for (String table : PATIENT_TABLES) {
			assertThat(jdbc.queryForObject("SELECT count(*) FROM " + table, Long.class))
					.as(table)
					.isZero();
		}
		assertThat(jdbc.queryForObject("SELECT count(*) FROM users", Long.class))
				.isOne();
	}

	@Test
	void practitionerRequiresClinic() {
		assertThatThrownBy(() -> jdbc.update("INSERT INTO users (role, state, email, first_name, last_name,"
						+ " employment_state, employment_start, password_hash) VALUES ('FCP', 'ACTIVE', 'a@b.dk', 'A', 'B',"
						+ " 'EMPLOYED', current_date, 'hash')"))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void emailIsUniqueIgnoringCase() {
		String sql = "INSERT INTO users (role, state, email, first_name, last_name, password_hash)"
				+ " VALUES ('SYSTEM_ADMIN', 'ACTIVE', ?, 'A', 'B', 'hash')";
		jdbc.update(sql, "admin@innowell.dk");

		assertThatThrownBy(() -> jdbc.update(sql, "Admin@Innowell.dk"))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void activePatientRequiresConsent() {
		long clinic = insert("INSERT INTO clinic (name, retention_period, state) VALUES ('K', 'FIVE_YEARS', 'ACTIVE')");

		assertThatThrownBy(() -> jdbc.update(
						"INSERT INTO patient (clinic_id, state, first_name) VALUES (?, 'ACTIVE', 'P')", clinic))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	private long insert(String sql, Object... args) {
		return jdbc.queryForObject(sql + " RETURNING id", Long.class, args);
	}
}
