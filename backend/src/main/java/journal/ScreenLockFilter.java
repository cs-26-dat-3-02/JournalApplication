package journal;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import journal.function.AccessControl;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Blocks the API while the user's screen is locked, so an unattended tablet does not give access to
 * patient data.
 *
 * <p>The user is still logged in, but every API request except login, logout and unlock is answered
 * with 423 Locked. The lock is stored in the session on the server by {@link
 * AccessControl#lockScreen}, so it cannot be avoided by reloading the app or calling the API directly.
 *
 * <p>The filter runs before the controllers, which therefore do not need to know about the lock.
 */
public class ScreenLockFilter extends OncePerRequestFilter {
	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
			throws ServletException, IOException {
		String path = request.getRequestURI();
		if (path.startsWith("/api/")
				&& !path.equals("/api/user/login")
				&& !path.equals("/api/user/logout")
				&& !path.equals("/api/user/access/unlock")) {
			HttpSession session = request.getSession(false);
			if (session != null && Boolean.TRUE.equals(session.getAttribute(AccessControl.SCREEN_LOCKED_ATTR))) {
				response.setStatus(HttpStatus.LOCKED.value());
				return;
			}
		}
		filterChain.doFilter(request, response);
	}
}
