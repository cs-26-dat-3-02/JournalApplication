package journal.api;

import journal.function.NotLoggedInException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Turns exceptions into HTTP errors: not logged in is 401, invalid input 400 and a broken domain
 * rule, e.g. correcting a draft, 409.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

	/** 401 Unauthorized: the user has no practitioner account. */
	@ExceptionHandler(NotLoggedInException.class)
	public ProblemDetail notLoggedIn(NotLoggedInException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, e.getMessage());
	}

	/** 400 Bad Request: the input is wrong, so sending the same again will not help. */
	@ExceptionHandler(IllegalArgumentException.class)
	public ProblemDetail badRequest(IllegalArgumentException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
	}

	/** 409 Conflict: the input is fine, but the object's state does not allow it, e.g. editing an approved note. */
	@ExceptionHandler(IllegalStateException.class)
	public ProblemDetail conflict(IllegalStateException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
	}
}
