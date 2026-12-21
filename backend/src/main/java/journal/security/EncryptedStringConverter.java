package journal.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Encrypts selected entity fields when they are saved and decrypts them when they are loaded.
 *
 * <p>An {@link AttributeConverter} is JPA's hook for storing a field differently from how Java sees
 * it. It has two methods, one for each direction, and Hibernate calls them itself. The type
 * parameters are the Java type and the column type, both {@code String} here.
 *
 * <p>Only fields marked with {@code @Convert(converter = EncryptedStringConverter.class)} are
 * converted, e.g. {@code JournalNote.subjective}:
 *
 * <pre>
 * save: "Sore heel" -&gt; convertToDatabaseColumn  -&gt; "enc:v1:..." -&gt; column
 * load: column      -&gt; convertToEntityAttribute -&gt; "Sore heel"  -&gt; field
 * </pre>
 *
 * <p>The advantage is that encryption is declared once per field. Services and entities work with
 * plaintext, so nobody can forget to encrypt before saving. The cost is that SQL cannot search or
 * sort these columns by their content, since the same text is encrypted differently each time.
 *
 * <p>This class only connects Hibernate to {@link FieldEncryptor}, which does the actual AES-256-GCM
 * encryption and leaves values unchanged when encryption is disabled. As a {@code @Component}, the
 * converter is created by Spring, which passes in the configured encryptor.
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

	/** Entity to database: Hibernate calls this to get the value it writes to the column. */
	@Override
	public String convertToDatabaseColumn(String attribute) {
		return encryptor.encryptString(attribute);
	}

	/** Database to entity: Hibernate calls this with the column value when it loads a row. */
	@Override
	public String convertToEntityAttribute(String dbData) {
		return encryptor.decryptString(dbData);
	}
}
