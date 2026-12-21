/**
 * Endpoints for the logged-in user: login and logout, creating users, and the user's own settings.
 *
 * <p>Login is based on a session. {@link journal.api.user.UserController} verifies the password once
 * and stores the user in the session, and the browser sends the {@code JSESSIONID} cookie with each
 * later request. The password is therefore not sent again, and the server can end the session at once.
 */
package journal.api.user;
