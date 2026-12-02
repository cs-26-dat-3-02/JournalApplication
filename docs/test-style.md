# Teststil (backend)

Alle testklasser i `backend/src/test/java/` har samme opbygning, så en reviewer kan åbne en hvilken som helst testfil og med det samme se, hvor tingene står, og hvorfor hver test findes.

## Opbygning af en fil

En testklasse har altid en `Tests`-sektion. En `Helpers`-sektion kommer kun med, når klassen har hjælpemetoder eller testdata. Sektionerne adskilles af bannere:

```java
class SchemaTest {

	@Autowired
	private JdbcTemplate jdbc;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	/** Runs an {@code INSERT} with plain SQL and returns the id Postgres generated for the new row. */
	private long insert(String sql, Object... args) { ... }

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: ...
	 */
	@Test
	void activePatientRequiresConsent() { ... }
}
```

- Felter, der sprøjtes ind med `@Autowired`, står øverst før bannerne, som i almindelig Java.
- Har klassen **ingen helpers**, udelades `Helpers`-banneret helt, og testene starter lige efter felterne. Tilføj ikke et tomt banner.
- Hjælpemetoder og testdata (fx `private static final List<String> PATIENT_TABLES`) står under `Helpers`, før testene.
- `Tests`-banneret udelades aldrig i en testklasse. Klasser uden tests, som `TestcontainersConfiguration`, er ikke testklasser og får ingen bannere.

## Bannerformat

Brug præcis dette format, så det er let at finde med `grep` og skiller sig ud visuelt:

```java
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
```

## Javadoc på hver test

Hver `@Test`-metode har en `/** ... */`-blok, så forklaringen også vises med hover (Shift+K) i editoren. Blokken:

1. Starter med `Purpose:` og forklarer i almindeligt sprog, **hvad testen sikrer, og hvorfor det betyder noget**: hvad ville gå galt, hvis det ikke holdt? Første sætning skal kunne stå alene.
2. Fortsætter i et nyt afsnit (`<p>`) med **konteksten**, dvs. de data testen bygger på, og **hvad der forventes**, fx en exception eller en statuskode, og hvilken klasse der giver den.

Forklaringen skal kunne læses af en, der ikke har læst implementeringen. Tekniske detaljer er velkomne, men efter første sætning. En test, der bevidst springes over med `@Disabled`, skal skrive betingelsen i `@Disabled("...")` og i `Purpose`-blokken.

Hjælpemetoder har almindelig Javadoc uden `Purpose:`, med `@param` når parametrene ikke siger sig selv.

### Eksempel

```java
/**
 * Purpose: A clinic can only be created with a retention period of 5, 7 or 10 years, so a wrong
 * value is caught when the clinic is created and not first when data is deleted.
 *
 * <p>1826 is five years in days, the mistake of passing days instead of years. The constructor must
 * throw IllegalArgumentException.
 */
@Test
void rejectsUnsupportedRetention() {
	assertThatThrownBy(() -> new Clinic("K", null, null, 1826)).isInstanceOf(IllegalArgumentException.class);
}
```

## Testnavne

Java-metoder kan ikke indeholde mellemrum, så testnavnet er en sætning i camelCase, der siger, hvad der skal holde:

- ✅ `rejectsUnsupportedRetention`
- ✅ `deletingPatientRemovesAllTheirData`
- ❌ `testClinic`
- ❌ `clinicTest2`

Vi bruger ikke `@DisplayName`, fordi den blot ville gentage metodenavnet. Navnet er overskriften og Javadoc'en er begrundelsen: de må gerne overlappe, men skal ikke sige det samme.
