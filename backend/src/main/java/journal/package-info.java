/**
 * The backend of the foot care journal: a Spring Boot application with a REST API and PostgreSQL.
 *
 * <p>The code is split into layers, and a request passes through them from top to bottom:
 *
 * <pre>
 * SecurityConfig, ScreenLockFilter   is the user logged in, and is the screen unlocked?
 *   journal.api                      HTTP and JSON, checks role and clinic
 *   journal.function                 use cases, e.g. "discard a draft"
 *   journal.model                    entities and the rules that always apply to them
 *   journal.repository               reads and writes entities in PostgreSQL
 * </pre>
 *
 * <p>{@link journal.security} is used from the side: it encrypts text fields and files as they are
 * stored, without the other layers having to do anything.
 */
package journal;
