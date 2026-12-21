package journal.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Encrypts and decrypts sensitive patient text and uploaded images with AES-256-GCM, so a stolen
 * database or disk cannot be read without the key.
 *
 * <p>Text comes from {@link EncryptedStringConverter} and files from {@link
 * journal.function.FileStorage}. Both are stored in the same way, apart from the marker in front:
 *
 * <pre>
 * text: "enc:v1:" + Base64(IV + ciphertext + tag)
 * file: "JENC" 1  + IV + ciphertext + tag
 * </pre>
 *
 * <ul>
 *   <li><b>AES-256</b> is symmetric: the same 256-bit key encrypts and decrypts.
 *   <li><b>GCM</b> is the mode AES runs in. It also produces the tag, a checksum that only the key
 *       can produce, so decryption fails if the data was changed or the key is wrong.
 *   <li><b>The IV</b> is a random start value, new for each encryption, so equal texts do not look
 *       equal in the database. It is not secret, but is needed to decrypt and is stored with the data.
 *   <li><b>Base64</b> is not encryption. It turns the bytes into text that fits in a text column.
 *   <li><b>The marker</b> shows that a value is encrypted. Values without it are returned unchanged,
 *       so data saved before encryption was enabled can still be read.
 * </ul>
 *
 * <p>Encryption is off by default. It is enabled with {@code journal.security.encryption.enabled} and
 * a Base64-encoded key in {@code journal.security.encryption.key}. The key must be kept outside the
 * database, and encrypted data cannot be recovered if the key is lost.
 */
@Component
public class FieldEncryptor {

	/** Prefix prepended to encrypted database strings so ciphertext can be told apart from plaintext. */
	public static final String TEXT_PREFIX = "enc:v1:";

	/** 5-byte magic header prepended to encrypted files on disk ({@code JENC} + format version 1). */
	public static final byte[] FILE_MAGIC = {'J', 'E', 'N', 'C', 1};

	private static final String TRANSFORMATION = "AES/GCM/NoPadding";
	private static final int KEY_BYTES = 32;
	private static final int IV_BYTES = 12;
	private static final int TAG_BITS = 128;

	private final boolean enabled;
	private final SecretKey key;
	private final SecureRandom random = new SecureRandom();

	/**
	 * Creates an encryptor from Spring configuration properties.
	 *
	 * <p>With Docker Compose the values travel from {@code .env} to an environment variable in the
	 * container ({@code ENCRYPTION_ENABLED} and {@code ENCRYPTION_KEY}), then to {@code
	 * application.properties}, and {@code @Value} reads them from there. Without Compose the environment
	 * variables must be set by hand, since Spring does not read {@code .env} itself.
	 *
	 * @param enabled whether new writes should be encrypted
	 * @param base64Key Base64-encoded 32-byte (256-bit) AES key; required when {@code enabled} is
	 *     {@code true}, and optional when {@code false} (still used to decrypt existing ciphertext if
	 *     present)
	 * @throws IllegalStateException if {@code enabled} is {@code true} without a valid 256-bit key
	 */
	@Autowired
	public FieldEncryptor(
			@Value("${journal.security.encryption.enabled:false}") boolean enabled,
			@Value("${journal.security.encryption.key:}") String base64Key) {
		this.enabled = enabled;
		this.key = parseKey(enabled, base64Key);
	}

	/** Creates a disabled instance that passes values through unchanged (e.g. for unit tests). */
	public static FieldEncryptor disabled() {
		return new FieldEncryptor(false, "");
	}

	/** Returns {@code true} when new writes are encrypted before hitting PostgreSQL or disk. */
	public boolean isEnabled() {
		return enabled;
	}

	/**
	 * Encrypts a UTF-8 string into {@code enc:v1:<base64(iv || ciphertext || tag)>}.
	 *
	 * <p>Returns {@code plaintext} unchanged when encryption is disabled or the value is
	 * {@code null}.
	 *
	 * @param plaintext the unencrypted field value
	 * @return the prefixed ciphertext, or the original value when disabled/{@code null}
	 */
	public String encryptString(String plaintext) {
		if (plaintext == null || !enabled) {
			return plaintext;
		}
		byte[] sealed = seal(plaintext.getBytes(StandardCharsets.UTF_8));
		return TEXT_PREFIX + Base64.getEncoder().encodeToString(sealed);
	}

	/**
	 * Decrypts a stored string if it starts with {@link #TEXT_PREFIX}.
	 *
	 * <p>Values without the prefix (for example dev seed rows created while encryption was off) are
	 * returned unchanged so existing plaintext data stays readable.
	 *
	 * @param stored the raw column value read from PostgreSQL
	 * @return the decrypted plaintext, or {@code stored} if it was not encrypted
	 * @throws IllegalStateException if the value is encrypted but the key is missing/wrong or the
	 *     data has been tampered with
	 */
	public String decryptString(String stored) {
		if (stored == null || !stored.startsWith(TEXT_PREFIX)) {
			return stored;
		}
		byte[] sealed = Base64.getDecoder().decode(stored.substring(TEXT_PREFIX.length()));
		return new String(open(sealed), StandardCharsets.UTF_8);
	}

	/**
	 * Encrypts raw file bytes (such as foot photos or signatures) and prepends {@link #FILE_MAGIC}.
	 *
	 * @param plaintext the raw image bytes
	 * @return {@code FILE_MAGIC || iv || ciphertext || tag}, or {@code plaintext} when disabled
	 */
	public byte[] encryptBytes(byte[] plaintext) {
		if (plaintext == null || !enabled) {
			return plaintext;
		}
		byte[] sealed = seal(plaintext);
		byte[] output = new byte[FILE_MAGIC.length + sealed.length];
		System.arraycopy(FILE_MAGIC, 0, output, 0, FILE_MAGIC.length);
		System.arraycopy(sealed, 0, output, FILE_MAGIC.length, sealed.length);
		return output;
	}

	/**
	 * Decrypts file bytes if they begin with {@link #FILE_MAGIC}; unencrypted legacy files are
	 * returned unchanged.
	 *
	 * @param stored the raw bytes read from disk
	 * @return the decrypted original file bytes
	 * @throws IllegalStateException if the file is encrypted but cannot be authenticated/decrypted
	 */
	public byte[] decryptBytes(byte[] stored) {
		if (stored == null || !hasFileMagic(stored)) {
			return stored;
		}
		byte[] sealed = Arrays.copyOfRange(stored, FILE_MAGIC.length, stored.length);
		return open(sealed);
	}

	/**
	 * The encryption shared by text and files. Creates a new random IV, encrypts with the key and IV,
	 * and returns {@code IV + ciphertext + tag}. An IV must never be reused with the same key, since
	 * that breaks the security of GCM.
	 */
	private byte[] seal(byte[] plaintext) {
		byte[] iv = new byte[IV_BYTES];
		random.nextBytes(iv);
		try {
			Cipher cipher = Cipher.getInstance(TRANSFORMATION);
			cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
			// Java's AES/GCM Cipher appends the 128-bit authentication tag to the end of ciphertext.
			byte[] ciphertext = cipher.doFinal(plaintext);
			byte[] output = new byte[IV_BYTES + ciphertext.length];
			System.arraycopy(iv, 0, output, 0, IV_BYTES);
			System.arraycopy(ciphertext, 0, output, IV_BYTES, ciphertext.length);
			return output;
		} catch (GeneralSecurityException e) {
			throw new IllegalStateException("Failed to encrypt value", e);
		}
	}

	/**
	 * The reverse of {@link #seal}. Takes the IV from the first 12 bytes and decrypts the rest. GCM
	 * checks the tag first and throws {@code AEADBadTagException} if the data was changed or the key
	 * is wrong, so corrupted text is never returned.
	 */
	private byte[] open(byte[] sealed) {
		if (key == null) {
			throw new IllegalStateException(
					"Encrypted data cannot be decrypted without journal.security.encryption.key");
		}
		if (sealed.length <= IV_BYTES) {
			throw new IllegalStateException("Encrypted payload is truncated");
		}
		byte[] iv = Arrays.copyOfRange(sealed, 0, IV_BYTES);
		byte[] ciphertext = Arrays.copyOfRange(sealed, IV_BYTES, sealed.length);
		try {
			Cipher cipher = Cipher.getInstance(TRANSFORMATION);
			cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
			return cipher.doFinal(ciphertext);
		} catch (GeneralSecurityException e) {
			throw new IllegalStateException("Failed to decrypt value (wrong key or tampered data)", e);
		}
	}

	/** Checks whether a byte array starts with the 5-byte {@link #FILE_MAGIC} header. */
	private static boolean hasFileMagic(byte[] data) {
		if (data.length < FILE_MAGIC.length) {
			return false;
		}
		for (int i = 0; i < FILE_MAGIC.length; i++) {
			if (data[i] != FILE_MAGIC[i]) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Decodes and validates the Base64 256-bit key. Fails fast at startup if encryption is enabled
	 * without a valid 32-byte key so data is never silently stored in plaintext.
	 */
	private static SecretKey parseKey(boolean enabled, String base64Key) {
		if (base64Key == null || base64Key.isBlank()) {
			if (enabled) {
				throw new IllegalStateException(
						"journal.security.encryption.key must be set when encryption is enabled");
			}
			return null;
		}
		byte[] decoded;
		try {
			decoded = Base64.getDecoder().decode(base64Key.trim());
		} catch (IllegalArgumentException e) {
			throw new IllegalStateException("journal.security.encryption.key must be valid Base64", e);
		}
		if (decoded.length != KEY_BYTES) {
			throw new IllegalStateException("journal.security.encryption.key must decode to 32 bytes (256 bits)");
		}
		return new SecretKeySpec(decoded, "AES");
	}
}
