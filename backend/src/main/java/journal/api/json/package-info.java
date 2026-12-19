/**
 * The JSON the API sends and receives, as records.
 *
 * <p>Jackson turns a record into JSON with one field per component, so the components here are the
 * API's contract with the frontend. Records named {@code ...Json} are answers and have a static {@code
 * of} that builds them from an entity. Records named {@code ...Request} are what the app sends.
 *
 * <p>Entities are not sent directly. Their relations go in circles (a note has registrations, and a
 * registration has a note), a new field on an entity would be exposed without anyone deciding it, and
 * renaming a Java field would break the app.
 *
 * <p>Conventions, implemented in {@link journal.api.json.Names}:
 *
 * <ul>
 *   <li>Enums are sent in camelCase: {@code FIRST_CONSULTATION} becomes {@code "firstConsultation"}.
 *   <li>Missing text is sent as {@code ""}, while missing dates and files are {@code null}.
 *   <li>Files are sent as a path, which the app fetches from {@code /api/files/{path}}.
 * </ul>
 */
package journal.api.json;
