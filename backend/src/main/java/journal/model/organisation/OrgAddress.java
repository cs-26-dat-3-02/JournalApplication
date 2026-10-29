package journal.model.organisation;

public final class OrgAddress {

	public static String fromEmail(String email) {
		final int cnt = email.lastIndexOf('@');
		if (cnt == 0 /* || regex?*/) {
			return null;
		} else {
			return email.substring(cnt);
		}
	}
}
