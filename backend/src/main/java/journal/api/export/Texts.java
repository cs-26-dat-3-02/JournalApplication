package journal.api.export;

import java.io.IOException;
import java.io.InputStream;
import java.util.EnumMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import journal.model.Language;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * The app's texts from the frontend's i18n files ({@code frontend/src/i18n}), so an export uses the
 * same words as the app. The build copies the files to {@code i18n/} on the classpath.
 */
@Component
public class Texts {

	private static final Pattern PLACEHOLDER = Pattern.compile("\\{(\\w+)\\}");

	private final Map<Language, Map<String, String>> dictionaries = new EnumMap<>(Language.class);

	public Texts(JsonMapper json) {
		for (Language language : Language.values()) {
			String file = "i18n/" + language.name().toLowerCase(Locale.ROOT) + ".json";
			try (InputStream in = new ClassPathResource(file).getInputStream()) {
				dictionaries.put(language, json.readValue(in, new TypeReference<Map<String, String>>() {}));
			} catch (IOException e) {
				throw new IllegalStateException(file + " is missing; the build copies it from frontend/src/i18n", e);
			}
		}
	}

	/** The text for {@code key}, in Danish if the language does not have it, as the app does. */
	public String get(Language language, String key) {
		return get(language, key, Map.of());
	}

	/** The text for {@code key} with its {@code {name}} placeholders filled in from {@code params}. */
	public String get(Language language, String key, Map<String, ?> params) {
		String template = dictionaries.get(language).get(key);
		if (template == null) {
			template = dictionaries.get(Language.DA).getOrDefault(key, key);
		}
		Matcher m = PLACEHOLDER.matcher(template);
		StringBuilder text = new StringBuilder();
		while (m.find()) {
			Object value = params.get(m.group(1));
			m.appendReplacement(text, Matcher.quoteReplacement(value == null ? m.group() : value.toString()));
		}
		return m.appendTail(text).toString();
	}

	/** Every key in the language's file, for checking that the files have the same keys. */
	Map<String, String> all(Language language) {
		return dictionaries.get(language);
	}
}
