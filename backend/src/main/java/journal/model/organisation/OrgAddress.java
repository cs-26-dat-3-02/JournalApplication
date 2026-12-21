package journal.model.organisation;

/** The part of an email that shows which organisation the user belongs to. */
public final class OrgAddress {

	/**
	 * Returns the end of the email with the {@code @}, e.g. {@code "@klinik.dk"}, or {@code null} if the email
	 * is not complete.
	 */
	public static String fromEmail(String email) {
		if (email == null) {
			return null;
		}
		int at = email.lastIndexOf('@');
		if (at <= 0 || at == email.length() - 1) {
			return null;
		}
		return email.substring(at);
	}
}
