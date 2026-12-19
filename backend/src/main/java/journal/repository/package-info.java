/**
 * Database access through Spring Data JPA.
 *
 * <p>The repositories are interfaces without implementations in our code. At startup, Spring creates
 * a proxy for each interface extending {@code JpaRepository<Entity, IdType>} and registers it as a
 * bean. The proxy provides {@code save}, {@code findById}, {@code findAll} and other common methods.
 *
 * <p>Other queries are derived from the method name, which refers to Java fields, not columns. The
 * examples are from {@link journal.repository.ClinicRepository}:
 *
 * <ul>
 *   <li>{@code findByState}: clinics where {@code state} equals the argument.
 *   <li>{@code findByNameContainingIgnoreCase}: clinics where {@code name} contains the argument,
 *       ignoring case.
 *   <li>{@code findByLogoPath}: follows the nested field {@code logo.path}.
 * </ul>
 *
 * <p>A name that does not match the entity's fields makes the application fail at startup. A method
 * returning {@code Optional} throws if more than one row matches, unless the name limits the result,
 * as in {@code findFirstBy}. Use {@code @Query} when a name cannot express the query, as in {@link
 * journal.repository.PatientRepository}.
 *
 * <p>See {@code docs/database.md} for how this fits with Hibernate and Flyway.
 */
package journal.repository;
