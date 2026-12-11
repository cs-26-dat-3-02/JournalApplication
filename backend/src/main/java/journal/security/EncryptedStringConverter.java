package journal.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * JPA attribute converter that transparently encrypts sensitive string columns on write and
 * decrypts them on read through {@link FieldEncryptor}.
 */
@Converter
@Component
public class EncryptedStringConverter implements AttributeConverter<String, String> {

	private final FieldEncryptor encryptor;

	@Autowired
	public EncryptedStringConverter(FieldEncryptor encryptor) {
		this.encryptor = encryptor;
	}

	/** Fallback constructor used by JPA test slices that do not load {@link FieldEncryptor}. */
	public EncryptedStringConverter() {
		this(FieldEncryptor.disabled());
	}

	@Override
	public String convertToDatabaseColumn(String attribute) {
		return encryptor.encryptString(attribute);
	}

	@Override
	public String convertToEntityAttribute(String dbData) {
		return encryptor.decryptString(dbData);
	}
}
