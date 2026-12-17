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
 * Filter responsible for enforcing the session lock mechanism.
 *
 * <p>
 * When a user's session has been marked as locked, the filter blocks
 * requests to protected API endpoints before they reach the application's
 * controllers. Only endpoints required for authentication or unlocking
 * the session remain accessible.
 */
public class ScreenLockFilter extends OncePerRequestFilter {
	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
			throws ServletException, IOException {
		String path = request.getRequestURI();
		if (path.startsWith("/api/")
				&& !path.equals("/api/user/login")
				&& !path.equals("/api/user/access/logout")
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
