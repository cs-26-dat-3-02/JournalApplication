package journal.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * JPA attribute converter that transparently encrypts annotated string fields on database write and
 * decrypts them on read through {@link FieldEncryptor}.
 *
 * <p>Registered as a Spring {@code @Component} so Hibernate's Spring bean container injects the
 * configured {@link FieldEncryptor}. The domain entities themselves stay unaware of encryption.
 */
@Converter
@Component
public class EncryptedStringConverter implements AttributeConverter<String, String> {

	private final FieldEncryptor encryptor;

	/** Creates the converter with the application's configured {@link FieldEncryptor} bean. */
	@Autowired
	public EncryptedStringConverter(FieldEncryptor encryptor) {
		this.encryptor = encryptor;
	}

	/** Fallback constructor used by JPA test slices ({@code @DataJpaTest}) without Spring beans. */
	public EncryptedStringConverter() {
		this(FieldEncryptor.disabled());
	}

	/** Called by Hibernate before INSERT/UPDATE to convert a Java string into its stored column value. */
	@Override
	public String convertToDatabaseColumn(String attribute) {
		return encryptor.encryptString(attribute);
	}

	/** Called by Hibernate after SELECT to restore the original plaintext string for the entity. */
	@Override
	public String convertToEntityAttribute(String dbData) {
		return encryptor.decryptString(dbData);
	}
}
