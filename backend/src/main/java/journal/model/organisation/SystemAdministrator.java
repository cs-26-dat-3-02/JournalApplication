package journal.model.organisation;

/** A system administrator. Planned; today they are only a {@link UserAccount} with the role. */
public class SystemAdministrator extends Person {

	private String organisation;
	private UserAccount account;
}
