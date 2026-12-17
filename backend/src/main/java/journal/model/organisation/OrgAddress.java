package journal.model.organisation;

public final class OrgAddress {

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
