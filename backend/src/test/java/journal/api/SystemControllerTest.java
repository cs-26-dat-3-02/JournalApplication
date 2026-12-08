package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import journal.TestcontainersConfiguration;
import journal.api.json.ClinicListItemJson;
import journal.api.json.CreateClinicRequest;
import journal.api.json.UpdateClinicRequest;
import journal.model.organisation.Clinic;
import journal.model.organisation.UserAccount;
import journal.repository.ClinicRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Calls {@link SystemController} as different users. The controller is annotated with
 * {@code @IsSystemAdmin}, so Spring Security checks the logged-in user's role before the method runs.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class SystemControllerTest {

	@Autowired
	private SystemController controller;

	@Autowired
	private ClinicRepository clinicRepository;

	@AfterEach
	void logOut() {
		SecurityContextHolder.clearContext();
	}

	/** Logs in as a user with `role`, the same way UserController does after a successful login. */
	private void logInAs(UserAccount.Role role) {
		SecurityContextHolder.getContext()
				.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
						"test", null, List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))));
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A system administrator gets the list, in the shape the frontend expects: the retention
	 * period as retentionPeriod and the state as camelCase text.
	 */
	@Test
	void systemAdminGetsTheList() {
		clinicRepository.save(new Clinic("Fodklinikken Testby", "Testvej 1, 9000 Aalborg", "98 11 22 33", 7));
		logInAs(UserAccount.Role.SYSTEM_ADMIN);

		List<ClinicListItemJson> rows = controller.list("testby");

		assertThat(rows).hasSize(1);
		assertThat(rows.get(0).name()).isEqualTo("Fodklinikken Testby");
		assertThat(rows.get(0).phone()).isEqualTo("98 11 22 33");
		assertThat(rows.get(0).retentionPeriod()).isEqualTo(7);
		assertThat(rows.get(0).state()).isEqualTo("setup");
	}

	/** Purpose: A clinic administrator must not see other clinics, so the list is refused. */
	@Test
	void clinicAdminIsRefused() {
		logInAs(UserAccount.Role.CLINIC_ADMIN);

		assertThatThrownBy(() -> controller.list(null)).isInstanceOf(AccessDeniedException.class);
	}

	/** Purpose: A foot care practitioner is refused too. */
	@Test
	void practitionerIsRefused() {
		logInAs(UserAccount.Role.FCP);

		assertThatThrownBy(() -> controller.list(null)).isInstanceOf(AccessDeniedException.class);
	}

	/** Purpose: Without a login nothing is returned. */
	@Test
	void notLoggedInIsRefused() {
		assertThatThrownBy(() -> controller.list(null)).isInstanceOf(AuthenticationException.class);
	}

	/** The request the "Opret klinik" dialog sends. */
	private static final CreateClinicRequest NEW_CLINIC = new CreateClinicRequest(
			"Fodklinikken Syd", "Søndergade 4, 6000 Kolding", null, 5, "Hans", "Hansen", "hans@syd.dk", "Hemmelig1!");

	/** Purpose: A system administrator can create a clinic, which then shows up in the list. */
	@Test
	void systemAdminCreatesClinic() {
		logInAs(UserAccount.Role.SYSTEM_ADMIN);

		controller.create(NEW_CLINIC);

		assertThat(controller.list("syd"))
				.extracting(ClinicListItemJson::adminName)
				.containsExactly("Hans Hansen");
	}

	/** Purpose: A clinic administrator cannot create clinics. */
	@Test
	void clinicAdminCannotCreateClinic() {
		logInAs(UserAccount.Role.CLINIC_ADMIN);

		assertThatThrownBy(() -> controller.create(NEW_CLINIC)).isInstanceOf(AccessDeniedException.class);
	}

	/** Purpose: A system administrator can edit a clinic by its id. */
	@Test
	void systemAdminEditsClinic() {
		Clinic clinic = clinicRepository.save(new Clinic("Fodklinikken Gammel", "Vej 1, 9000 Aalborg", null, 5));
		logInAs(UserAccount.Role.SYSTEM_ADMIN);

		controller.edit(clinic.getId(), new UpdateClinicRequest("Fodklinikken Ny", "Vej 2, 9000 Aalborg", null, 7));

		assertThat(controller.list("Fodklinikken Ny"))
				.extracting(ClinicListItemJson::retentionPeriod)
				.containsExactly(7);
	}

	/** Purpose: An unknown clinic id is answered with 404 Not Found. */
	@Test
	void unknownClinicIsNotFound() {
		logInAs(UserAccount.Role.SYSTEM_ADMIN);

		assertThatThrownBy(() -> controller.deactivate(-1))
				.isInstanceOfSatisfying(
						ResponseStatusException.class,
						e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
	}

	/** Purpose: A clinic administrator can neither edit nor deactivate clinics. */
	@Test
	void clinicAdminCannotEditOrDeactivate() {
		Clinic clinic = clinicRepository.save(new Clinic("Fodklinikken Fremmed", "Vej 3", null, 5));
		logInAs(UserAccount.Role.CLINIC_ADMIN);

		assertThatThrownBy(() -> controller.edit(clinic.getId(), new UpdateClinicRequest("X", "Y", null, 5)))
				.isInstanceOf(AccessDeniedException.class);
		assertThatThrownBy(() -> controller.deactivate(clinic.getId())).isInstanceOf(AccessDeniedException.class);
	}
}
