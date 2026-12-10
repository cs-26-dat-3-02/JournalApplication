package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.lang.reflect.Method;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;
import journal.TestcontainersConfiguration;
import journal.model.organisation.Clinic;
import journal.model.organisation.UserAccount;
import journal.model.organisation.UserAccount.Role;
import journal.repository.ClinicRepository;
import journal.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * Checks that a user only reaches the patient data of the user's own clinic, that patient data
 * needs the role of a foot care practitioner or clinic administrator, and that a request without a
 * login is answered 401.
 *
 * <p>The dev seed has one clinic, clinic 1, with patient 1, notes 1–4, findings 1–4, registrations
 * 101–302 and close-up closeups/301-1.jpg. Each test adds the users it needs and is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ClinicAccessApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserRepository users;

	@Autowired
	private ClinicRepository clinics;

	@Autowired
	@Qualifier("requestMappingHandlerMapping")
	private RequestMappingHandlerMapping mappings;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static final String JSON = MediaType.APPLICATION_JSON_VALUE;

	/** Endpoints that need no role because they only concern the logged-in user or shared data. */
	private static final Set<String> WITHOUT_ROLE = Set.of(
			"UserController.logIn",
			"UserController.me",
			"UserController.logOut",
			"UserSettingsController.changePassword",
			"LockScreenController.lock",
			"LockScreenController.unlock",
			"SymbolTypeController.symbolTypes");

	/** Creates an active user in the given clinic with the given role and returns a logged-in session. */
	private MockHttpSession userIn(Long clinicId, Role role, String email) {
		return TestSessions.forUser(users.save(new UserAccount(
				clinicId,
				role,
				UserAccount.State.ACTIVE,
				email,
				"x",
				"Anden",
				"Bruger",
				null,
				"12345678",
				LocalDate.of(1980, 1, 1),
				5,
				UserAccount.EmploymentState.EMPLOYED)));
	}

	/** Creates a second clinic and returns a logged-in clinic administrator session for it. */
	private MockHttpSession userInOtherClinic() {
		Clinic other = clinics.save(new Clinic("Anden klinik", "Andenvej 1, 9000 Aalborg", "98 00 00 00", 5));
		return userIn(other.getId(), Role.CLINIC_ADMIN, "anden@klinik.dk");
	}

	/** Checks whether the handler method or its controller class declares {@code @PreAuthorize}. */
	private static boolean hasRole(HandlerMethod handler) {
		Method method = handler.getMethod();
		return AnnotatedElementUtils.hasAnnotation(method, PreAuthorize.class)
				|| AnnotatedElementUtils.hasAnnotation(handler.getBeanType(), PreAuthorize.class);
	}

	/** One request per endpoint that reads or changes clinic 1's patient data. */
	static Stream<Arguments> clinicEndpoints() {
		return Stream.of(
						get("/api/clinics/1/overview"),
						get("/api/clinics/1/patients"),
						post("/api/clinics/1/patients").contentType(JSON).content("{}"),
						get("/api/patients/1/overview"),
						get("/api/patients/1/findings?side=right&view=top"),
						get("/api/patients/1/journal-notes"),
						get("/api/patients/1/combined-journal?field=subjective&period=all"),
						multipart("/api/patients/1/consentRegistration")
								.file(new MockMultipartFile("signature", new byte[] {1}))
								.param("consent", "{}"),
						post("/api/patients/1/consentWithdrawal"),
						post("/api/patients/1/health").contentType(JSON).content("[]"),
						post("/api/patients/1/master").contentType(JSON).content("{}"),
						post("/api/patients/1/deletion?requestedByPatient=true"),
						post("/api/patients/1/personalData")
								.contentType(JSON)
								.content("{\"contents\":[],\"format\":\"pdf\"}"),
						post("/api/patients/1/journal-notes"),
						get("/api/journal-notes/1/corrections"),
						post("/api/journal-notes/1/corrections")
								.contentType(JSON)
								.content("{\"field\":\"subjective\",\"text\":\"x\"}"),
						patch("/api/journal-notes/4/text")
								.contentType(JSON)
								.content("{\"field\":\"subjective\",\"text\":\"x\"}"),
						multipart("/api/journal-notes/4/images/1/top"),
						post("/api/journal-notes/4/compose"),
						post("/api/journal-notes/4/approve"),
						delete("/api/journal-notes/4"),
						post("/api/findings")
								.contentType(JSON)
								.content(
										"{\"overviewImageId\":31,\"symbolTypeId\":1,\"position\":{\"x\":0.5,\"y\":0.5}}"),
						get("/api/findings/1/registrations"),
						post("/api/findings/1/registrations")
								.contentType(JSON)
								.content("{\"noteId\":4,\"overviewImageId\":31,\"position\":{\"x\":0.5,\"y\":0.5}}"),
						post("/api/findings/1/resolve").contentType(JSON).content("{\"noteId\":4}"),
						post("/api/findings/3/reopen")
								.contentType(JSON)
								.content("{\"noteId\":4,\"overviewImageId\":31,\"position\":{\"x\":0.5,\"y\":0.5}}"),
						patch("/api/finding-registrations/302")
								.contentType(JSON)
								.content("{}"),
						multipart("/api/finding-registrations/302/close-ups")
								.file(new MockMultipartFile("file", new byte[] {1})),
						delete("/api/finding-registrations/302"),
						get("/api/files/closeups/301-1.jpg"))
				.map(request -> {
					MockHttpServletRequest built = request.buildRequest(new MockServletContext());
					return Arguments.of(built.getMethod() + " " + built.getRequestURI(), request);
				});
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A user from another clinic is refused every endpoint with clinic 1's data, both
	 * reading and changing it, even though the user has the clinic admin role.
	 *
	 * <p>A clinic administrator in a newly created second clinic calls each request from
	 * {@link #clinicEndpoints()}. Every call must return 403 Forbidden.
	 */
	@ParameterizedTest(name = "{0}")
	@MethodSource("clinicEndpoints")
	void otherClinicIsRefused(String name, AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
		mvc.perform(request.session(userInOtherClinic())).andExpect(status().isForbidden());
	}

	/**
	 * Purpose: A system administrator manages clinics, not patients, so patient data is refused.
	 *
	 * <p>A {@code SYSTEM_ADMIN} user without a clinic calls each request from
	 * {@link #clinicEndpoints()}. Every call must return 403 Forbidden.
	 */
	@ParameterizedTest(name = "{0}")
	@MethodSource("clinicEndpoints")
	void systemAdminIsRefused(String name, AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
		mvc.perform(request.session(userIn(null, Role.SYSTEM_ADMIN, "system@klinik.dk")))
				.andExpect(status().isForbidden());
	}

	/**
	 * Purpose: A request without a login is answered 401 Unauthorized, not 403 Forbidden, so the app
	 * can tell "not logged in" apart from "logged in, but not allowed".
	 *
	 * <p>Calls each request from {@link #clinicEndpoints()} without a session. Spring Security answers
	 * 403 by default, so every call must return the 401 that {@code SecurityConfig} sets up.
	 */
	@ParameterizedTest(name = "{0}")
	@MethodSource("clinicEndpoints")
	void withoutLoginIsUnauthorized(String name, AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
		mvc.perform(request).andExpect(status().isUnauthorized());
	}

	/**
	 * Purpose: When the app starts it asks who is logged in, and before login the answer is 401, so
	 * the browser console does not report a 403 as if access had been refused.
	 *
	 * <p>Requests {@code /api/user/me} without a session. It must return 401 Unauthorized.
	 */
	@Test
	void meWithoutLoginIsUnauthorized() throws Exception {
		mvc.perform(get("/api/user/me")).andExpect(status().isUnauthorized());
	}

	/**
	 * Purpose: A foot care practitioner at the clinic reaches the patient and the patient's photos.
	 *
	 * <p>An {@code FCP} user in clinic 1 requests patient 1's overview and close-up
	 * {@code closeups/301-1.jpg}. Both requests must return 200 OK.
	 */
	@Test
	void practitionerAtTheClinicIsAllowed() throws Exception {
		MockHttpSession practitioner = userIn(1L, Role.FCP, "fodterapeut@klinik.dk");

		mvc.perform(get("/api/patients/1/overview").session(practitioner)).andExpect(status().isOk());
		mvc.perform(get("/api/files/closeups/301-1.jpg").session(practitioner)).andExpect(status().isOk());
	}

	/**
	 * Purpose: Every endpoint states which role it needs, so a new endpoint cannot be added without
	 * deciding who may call it.
	 *
	 * <p>Scans all Spring MVC handlers under {@code journal.*} and checks that each declares
	 * {@code @PreAuthorize} on the method or class, unless it is listed in {@link #WITHOUT_ROLE}.
	 * No handler may be missing.
	 */
	@Test
	void everyEndpointRequiresRole() {
		List<String> missing = mappings.getHandlerMethods().values().stream()
				.filter(handler -> handler.getBeanType().getPackageName().startsWith("journal"))
				.filter(handler -> !hasRole(handler))
				.map(handler -> handler.getBeanType().getSimpleName() + "."
						+ handler.getMethod().getName())
				.filter(name -> !WITHOUT_ROLE.contains(name))
				.toList();

		assertThat(missing).isEmpty();
	}
}
