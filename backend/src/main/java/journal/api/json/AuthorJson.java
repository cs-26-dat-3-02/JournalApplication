package journal.api.json;

import journal.model.organisation.FootCarePractitioner;

/** Only the name of a practitioner, so notes don't expose account details. */
public record AuthorJson(Long id, String firstName, String lastName) {

	public static AuthorJson of(FootCarePractitioner p) {
		return new AuthorJson(p.getId(), p.getFirstName(), p.getLastName());
	}
}
