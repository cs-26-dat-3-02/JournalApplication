package journal.function;

/** Thrown when no practitioner is logged in. The API answers 401. */
public class NotLoggedInException extends RuntimeException {

	public NotLoggedInException() {
		super("No user is logged in");
	}
}
