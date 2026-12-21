package journal.api.json;

import java.util.Locale;
import journal.model.FileReference;

/** Converts between Java enum names ({@code FIRST_CONSULTATION}) and the frontend's ({@code firstConsultation}). */
public final class Names {

	private Names() {}

	/** The name the frontend uses, e.g. {@code "firstConsultation"}, or {@code null} if there is no value. */
	public static String of(Enum<?> value) {
		if (value == null) {
			return null;
		}
		String[] words = value.name().toLowerCase(Locale.ROOT).split("_");
		StringBuilder name = new StringBuilder(words[0]);
		for (int i = 1; i < words.length; i++) {
			name.append(Character.toUpperCase(words[i].charAt(0))).append(words[i].substring(1));
		}
		return name.toString();
	}

	/**
	 * The constant named {@code name} in the frontend's form.
	 *
	 * @throws IllegalArgumentException if there is none, which the API answers with 400
	 */
	public static <E extends Enum<E>> E parse(Class<E> type, String name) {
		for (E value : type.getEnumConstants()) {
			if (of(value).equals(name)) {
				return value;
			}
		}
		throw new IllegalArgumentException("Unknown " + type.getSimpleName() + ": " + name);
	}

	/** The file's path, or {@code null} if there is no file. */
	static String path(FileReference file) {
		return file == null ? null : file.path();
	}

	/** Missing text becomes {@code ""}, so the frontend never gets {@code null} text. */
	static String text(String text) {
		return text == null ? "" : text;
	}
}
