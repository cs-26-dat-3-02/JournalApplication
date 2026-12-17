package journal.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

/**
 * Unit tests for {@link FieldEncryptor}: toggle behaviour, random IV generation, GCM tamper
 * detection, legacy plaintext compatibility, and fail-fast key validation.
 */
class FieldEncryptorTest {

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static String keyFilledWith(byte fill) {
		byte[] bytes = new byte[32];
		java.util.Arrays.fill(bytes, fill);
		return Base64.getEncoder().encodeToString(bytes);
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: When encryption is enabled, strings round-trip cleanly and encrypting the same
	 * plaintext twice produces different ciphertexts (fresh random IV per write).
	 *
	 * <p>Encrypts a Danish journal note text twice with a valid 256-bit key. Both ciphertexts must
	 * carry {@link FieldEncryptor#TEXT_PREFIX}, differ from each other, not contain the plaintext,
	 * and decrypt back to the original string.
	 */
	@Test
	void encryptsStringsWithFreshRandomIv() {
		FieldEncryptor encryptor = new FieldEncryptor(true, keyFilledWith((byte) 1));
		String plaintext = "Diabetes mellitus type 2 – smerter i højre storetå";

		String first = encryptor.encryptString(plaintext);
		String second = encryptor.encryptString(plaintext);

		assertThat(first).startsWith(FieldEncryptor.TEXT_PREFIX).doesNotContain("Diabetes");
		assertThat(second).startsWith(FieldEncryptor.TEXT_PREFIX).isNotEqualTo(first);
		assertThat(encryptor.decryptString(first)).isEqualTo(plaintext);
		assertThat(encryptor.decryptString(second)).isEqualTo(plaintext);
	}

	/**
	 * Purpose: When encryption is enabled, file bytes are sealed with {@link FieldEncryptor#FILE_MAGIC}
	 * and round-trip back to the exact original bytes.
	 *
	 * <p>Encrypts a minimal PNG byte sequence, verifies the raw output starts with the encryption
	 * magic header instead of the PNG header, and checks that decryption restores the original bytes.
	 */
	@Test
	void encryptsAndDecryptsFileBytes() {
		FieldEncryptor encryptor = new FieldEncryptor(true, keyFilledWith((byte) 2));
		byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};

		byte[] encrypted = encryptor.encryptBytes(png);

		assertThat(encrypted).startsWith(FieldEncryptor.FILE_MAGIC);
		assertThat(encryptor.decryptBytes(encrypted)).isEqualTo(png);
	}

	/**
	 * Purpose: Turning encryption off must pass new writes through as plaintext, while still allowing
	 * decryption of previously encrypted values if the key remains configured.
	 *
	 * <p>Encrypts a value with an enabled instance, then creates a disabled instance with the same
	 * key. New writes remain plaintext, and the earlier ciphertext still decrypts.
	 */
	@Test
	void disabledEncryptorWritesPlaintextButCanStillDecryptWithKey() {
		String key = keyFilledWith((byte) 3);
		String encrypted = new FieldEncryptor(true, key).encryptString("Hemmelig note");

		FieldEncryptor disabled = new FieldEncryptor(false, key);

		assertThat(disabled.encryptString("Klartekst")).isEqualTo("Klartekst");
		assertThat(disabled.decryptString(encrypted)).isEqualTo("Hemmelig note");
	}

	/**
	 * Purpose: Existing unencrypted rows and files (for example dev seed data) must stay readable
	 * when encryption is turned on.
	 *
	 * <p>Passes an unprefixed string and raw PNG bytes to an enabled encryptor's decrypt methods and
	 * verifies both are returned unchanged.
	 */
	@Test
	void legacyPlaintextValuesRemainReadable() {
		FieldEncryptor encryptor = new FieldEncryptor(true, keyFilledWith((byte) 4));
		byte[] rawPng = {(byte) 0x89, 'P', 'N', 'G'};

		assertThat(encryptor.decryptString("Legacy plaintext")).isEqualTo("Legacy plaintext");
		assertThat(encryptor.decryptBytes(rawPng)).isEqualTo(rawPng);
	}

	/**
	 * Purpose: AES-GCM authentication must reject tampered ciphertext or decryption with the wrong
	 * key rather than returning corrupted health data.
	 *
	 * <p>Encrypts a string with key A, then tries decrypting both a bit-flipped copy with key A and
	 * the original ciphertext with key B. Both must throw {@link IllegalStateException}.
	 */
	@Test
	void tamperedCiphertextOrWrongKeyFailsDecryption() {
		FieldEncryptor encryptorA = new FieldEncryptor(true, keyFilledWith((byte) 5));
		FieldEncryptor encryptorB = new FieldEncryptor(true, keyFilledWith((byte) 6));
		String encrypted = encryptorA.encryptString("Metformin 500 mg");

		byte[] payload = Base64.getDecoder().decode(encrypted.substring(FieldEncryptor.TEXT_PREFIX.length()));
		payload[payload.length - 1] ^= 0x01;
		String tampered = FieldEncryptor.TEXT_PREFIX + Base64.getEncoder().encodeToString(payload);

		assertThatThrownBy(() -> encryptorA.decryptString(tampered)).isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> encryptorB.decryptString(encrypted)).isInstanceOf(IllegalStateException.class);
	}

	/**
	 * Purpose: Starting with encryption enabled but a missing or wrong-length key must fail fast so
	 * the application never silently stores plaintext when encryption was requested.
	 *
	 * <p>Constructs {@link FieldEncryptor} with {@code enabled=true} and an empty key, invalid
	 * Base64, and a 16-byte key. Every call must throw {@link IllegalStateException}.
	 */
	@Test
	void enabledWithoutValid256BitKeyFailsFast() {
		String shortKey = Base64.getEncoder().encodeToString(new byte[16]);

		assertThatThrownBy(() -> new FieldEncryptor(true, "")).isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> new FieldEncryptor(true, "not-valid-base64!!!"))
				.isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> new FieldEncryptor(true, shortKey)).isInstanceOf(IllegalStateException.class);
	}
}
