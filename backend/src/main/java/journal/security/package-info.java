/**
 * Encryption of sensitive data before it is stored.
 *
 * <p>{@link journal.security.FieldEncryptor} does the encryption. Text fields reach it through {@link
 * journal.security.EncryptedStringConverter}, and images through {@link
 * journal.function.FileStorage}.
 *
 * <p>Login and access are handled elsewhere, in {@link journal.SecurityConfig} and {@link
 * journal.function.AccessControl}.
 */
package journal.security;
