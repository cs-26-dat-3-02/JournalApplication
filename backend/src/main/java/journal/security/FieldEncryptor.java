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
 * Application-level authenticated encryption (AES-256-GCM) for sensitive patient text and uploaded
 * images before they are written to PostgreSQL or the filesystem.
 *
 * <p>Controlled via {@code journal.security.encryption.enabled} and a Base64-encoded 256-bit key in
 * {@code journal.security.encryption.key}. Encrypted values carry a versioned prefix so legacy
 * plaintext rows/files remain readable while migrating or toggling encryption.
 */
@Component
public class FieldEncryptor {

	public static final String TEXT_PREFIX = "enc:v1:";
	public static final byte[] FILE_MAGIC = {'J', 'E', 'N', 'C', 1};

	private static final String TRANSFORMATION = "AES/GCM/NoPadding";
	private static final int KEY_BYTES = 32;
	private static final int IV_BYTES = 12;
	private static final int TAG_BITS = 128;

	private final boolean enabled;
	private final SecretKey key;
	private final SecureRandom random = new SecureRandom();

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

	public boolean isEnabled() {
		return enabled;
	}

	/** Encrypts {@code plaintext} when enabled; returns {@code null} for {@code null}. */
	public String encryptString(String plaintext) {
		if (plaintext == null || !enabled) {
			return plaintext;
		}
		byte[] sealed = seal(plaintext.getBytes(StandardCharsets.UTF_8));
		return TEXT_PREFIX + Base64.getEncoder().encodeToString(sealed);
	}

	/**
	 * Decrypts a stored string if it carries {@link #TEXT_PREFIX}; unprefixed legacy plaintext is
	 * returned unchanged.
	 */
	public String decryptString(String stored) {
		if (stored == null || !stored.startsWith(TEXT_PREFIX)) {
			return stored;
		}
		byte[] sealed = Base64.getDecoder().decode(stored.substring(TEXT_PREFIX.length()));
		return new String(open(sealed), StandardCharsets.UTF_8);
	}

	/** Encrypts raw file bytes when enabled, prefixing {@link #FILE_MAGIC}. */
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
	 * Decrypts stored file bytes if they start with {@link #FILE_MAGIC}; legacy unencrypted files
	 * are returned unchanged.
	 */
	public byte[] decryptBytes(byte[] stored) {
		if (stored == null || !hasFileMagic(stored)) {
			return stored;
		}
		byte[] sealed = Arrays.copyOfRange(stored, FILE_MAGIC.length, stored.length);
		return open(sealed);
	}

	private byte[] seal(byte[] plaintext) {
		byte[] iv = new byte[IV_BYTES];
		random.nextBytes(iv);
		try {
			Cipher cipher = Cipher.getInstance(TRANSFORMATION);
			cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
			byte[] ciphertext = cipher.doFinal(plaintext);
			byte[] output = new byte[IV_BYTES + ciphertext.length];
			System.arraycopy(iv, 0, output, 0, IV_BYTES);
			System.arraycopy(ciphertext, 0, output, IV_BYTES, ciphertext.length);
			return output;
		} catch (GeneralSecurityException e) {
			throw new IllegalStateException("Failed to encrypt value", e);
		}
	}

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
