/**
 * The REST API. Controllers translate between HTTP and the use cases in {@link journal.function}.
 *
 * <p>A typical controller method does three things: it loads the entity from the id in the URL, checks
 * with {@link journal.function.AccessControl#checkAccess} that the entity belongs to the user's
 * clinic, and calls a service. The result is converted to a record from {@link journal.api.json}, so
 * the JSON does not follow the entities directly.
 *
 * <p>Controllers do not handle errors from the domain themselves. The model throws ordinary
 * exceptions, and {@link journal.api.ApiExceptionHandler} turns them into status codes.
 *
 * <p>Most controllers are {@code @Transactional(readOnly = true)}, with {@code @Transactional} on the
 * methods that write. The transaction starts here and not only in the service, because the conversion
 * to JSON reads lazy relations, which only works while the transaction is open.
 */
package journal.api;
