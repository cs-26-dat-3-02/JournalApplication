package journal.api.export;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import journal.model.Language;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

/**
 * Reads the frontend's i18n files, which the build copies to the classpath, without Spring. The
 * export depends on them, so a missing file or key shows up here first.
 */
class TextsTest {

	private final Texts texts = new Texts(JsonMapper.builder().build());

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A text is looked up in the given language, with its placeholders filled in, so the
	 * export uses the same words as the app.
	 *
	 * <p>Looks up {@code export.title} in English with a name, and {@code side.left} in German.
	 * Expects the texts from {@code en.json} and {@code de.json}.
	 */
	@Test
	void textIsInTheLanguageWithPlaceholdersFilledIn() {
		assertThat(texts.get(Language.EN, "export.title", Map.of("name", "Anna Testesen")))
				.isEqualTo("Personal data for Anna Testesen");
		assertThat(texts.get(Language.DE, "side.left")).isEqualTo("Linker Fuß");
	}

	/**
	 * Purpose: An unknown key is shown as itself, so a missing text is visible in the PDF but does not
	 * stop the export.
	 *
	 * <p>Looks up a key that no file has. Expects the key back, as {@code t()} in the app does.
	 */
	@Test
	void unknownKeyIsShownAsItself() {
		assertThat(texts.get(Language.DA, "export.unknown")).isEqualTo("export.unknown");
	}

	/**
	 * Purpose: Every text the export adds is translated, so a PDF is never in two languages.
	 *
	 * <p>Checks that every {@code export.*} key in {@code da.json} is also in {@code en.json} and
	 * {@code de.json}. Other keys may still be missing in English and German; they fall back to
	 * Danish.
	 */
	@Test
	void exportTextsExistInAllLanguages() {
		for (String key : texts.all(Language.DA).keySet()) {
			if (key.startsWith("export.")) {
				assertThat(texts.all(Language.EN)).as(key).containsKey(key);
				assertThat(texts.all(Language.DE)).as(key).containsKey(key);
			}
		}
	}
}
