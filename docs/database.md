# Database

## Overblik

Vi anvender her tre ting der hver har sit ansvar:

- **JDBC-driveren:** forbindelse mellem Java og Postgres. Den sender SQL og giver rækker tilbage, men kender ikke vores klasser.
- **Hibernate:** er en ORM (Object-relational mapper). Hibernate bruger JDBC-driveren og skriver SQL. Den læser annotationerne på vores klasser og laver rækker om til objekter og tilbage.
- **Spring:** sætter det hele op ud fra `application.properties`, laver implementeringen af vores repository-interfaces (Spring Data JPA) og styrer transaktioner.

Derudover bruger vi **Flyway** til at oprette og ændre tabellerne, og **PostgreSQL 18** som database.

```
service → repository (Spring Data) → Hibernate → JDBC-driver → PostgreSQL
                                                                  ↑
                                                    Flyway opretter tabellerne
```

Vi skriver selv tre ting: tabellerne som SQL-filer, annotationerne på klasserne og repository-interfaces.

## Tabeller (Flyway)

Tabellerne oprettes og ændres kun gennem SQL-filer i `backend/src/main/resources/db/migration/`. Flyway kører de nye filer, når appen eller testene starter, og gemmer i `flyway_schema_history`, hvilke der er kørt.

`V1__initial_schema.sql` er udgangspunktet med alle tabeller. Ændringer derefter kommer som `V2`, `V3` osv. og indeholder kun selve ændringen, f.eks. `ALTER TABLE`. Det samlede schema er alle filerne kørt i rækkefølge.

| Område | Tabeller |
| --- | --- |
| Organisation | `clinic`, `users` (FCP, klinikadministrator og systemadministrator, adskilt af `role`) |
| Patient | `patient`, `health_entry`, `log_entry`, `foot` |
| Journal | `journal_note`, `correction`, `overview_image` |
| Fund | `symbol_type`, `finding`, `finding_registration`, `close_up_image` |

**Konventioner:**

- Filnavne er `V<nummer>__<beskrivelse>.sql`. En fil, der er kørt, rettes aldrig. Ændringer kommer i en ny fil.
- Tabeller og kolonner skrives i `snake_case`. Hibernate mapper selv `retentionYears` til `retention_years`.
- Id'er er `bigint GENERATED ALWAYS AS IDENTITY`.
- Enums er `varchar` med et `CHECK` og gemmer navnet, f.eks. `'ACTIVE'`.
- Fremmednøgler har et index.

**Valg i schemaet:**

- **`users` og `patient` er adskilt.** Brugere logger ind og slettes aldrig. Patienter logger ikke ind og skal slettes efter opbevaringsperioden. Rollespecifikke kolonner i `users`, som `employment_*` og `organisation`, er nullable og styres af `CHECK`-regler.
- **Alt under `patient` har `ON DELETE CASCADE`.** Én `DELETE FROM patient` fjerner noter, billeder, fund, log og helbredsdata (GDPR).
- **Referencer til `users` har ingen cascade.** Forfattere af noter og rettelser bevares, også når en ansat er stoppet.
- **Afledte felter gemmes ikke.** Det gælder `lastActivity`, `firstRegistered` og notatets titel. De beregnes i Java.
- **Opbevaringsperioden gemmes i år som et tal.** `retention_years` er 5, 7 eller 10, ligesom `RetentionPeriod` i frontend, så værdien sendes direkte uden mapping. Slettedatoen beregnes med `plusYears`, så skudår håndteres af Java.

## Entities

En entity er en klasse, Hibernate kobler til en tabel. Annotationerne er metadata, som Hibernate læser ved opstart, og vi annoterer kun dér, hvor standarden ikke passer.

| Annotation | Bruges til |
| --- | --- |
| `@Entity` | Klassen svarer til en tabel |
| `@Id` + `@GeneratedValue(strategy = IDENTITY)` | Primærnøglen. Postgres vælger værdien |
| `@Enumerated(EnumType.STRING)` | Enum gemmes som tekst (standarden er et tal) |
| `@Column(name = …, nullable = false)` | Når kolonnenavnet afviger, eller kolonnen er `NOT NULL` |
| `@Embedded` / `@Embeddable` | Værdiobjekter som `FileReference` gemmes som kolonner i samme tabel |
| `@ManyToOne` / `@OneToMany(mappedBy = …)` | Relationer via fremmednøgler |
| `@Transient` | Feltet gemmes ikke |

Hver entity har en `protected` constructor uden parametre, som Hibernate bruger, når den henter en række.

Hibernate kører med `ddl-auto=validate`. Den ændrer aldrig tabellerne, men tjekker ved opstart, at entities og tabeller passer sammen. En ændring kræver derfor både en migration og en ændring i klassen.

Patient, fod, fund, journalnote, rettelse og `UserAccount` er mappet. Patientloggen og `FootCarePractitioner.account` er endnu `@Transient`.

- **`FootCarePractitioner` mapper `users`** med `@SQLRestriction`, så kun fodterapeuter og klinikadministratorer hentes.
- **Lazy relationer.** `open-in-view` er slået fra, så lazy relationer kun kan læses inde i en transaktion. Controllerne i `journal.api` er derfor `@Transactional(readOnly = true)`, fordi omsætningen til JSON læser relationerne. `default_batch_fetch_size=50` henter dem i bundter i stedet for én query pr. række.
- **Rettelser.** `JournalNote.correct` gemmer den tidligere tekst som en `Correction`, før feltet ændres. En godkendt note overskrives derfor aldrig uden spor.
- **Seneste aktivitet.** `Patient.lastActivity` er den dato, opbevaringsperioden regnes fra (`Clinic.deletionDate`). Det er den seneste af patientens oprettelsesdato og noternes konsultationsdatoer, kladder medregnet. Ændringer af stamdata, samtykke eller billeder tæller ikke.

## Repositories

Vi henter og gemmer data gennem interfaces i `journal.repository`. Spring laver implementeringen.

```java
public interface ClinicRepository extends JpaRepository<Clinic, Long> {
	List<Clinic> findByState(Clinic.State state);
}
```

`JpaRepository` giver `save`, `findById`, `findAll`, `delete` og `count`. Queries skrives på tre måder:

| Måde | Eksempel |
| --- | --- |
| Metodenavn (foretrukket) | `List<Clinic> findByNameContainingIgnoreCase(String query);` |
| `@Query` med JPQL (klasse- og feltnavne) | `@Query("SELECT p FROM Patient p WHERE p.clinic.id = :id ORDER BY p.lastName")` |
| `@Query(nativeQuery = true)` (ren SQL) | Når vi har brug for noget, der kun findes i Postgres |

Repositories bruges fra services i `journal.function` og gives gennem constructoren. Metoder, der læser eller skriver, er `@Transactional`, så alle ændringer rulles tilbage, hvis noget fejler.

Sæt `spring.jpa.show-sql=true` for at se den SQL, Hibernate sender.

## Eksempeldata

`db/dev/R__dev_seed.sql` er en *repeatable* Flyway-migration (`R__`). Den køres igen, hver gang filen ændres. Kun `dev`-profilen har `db/dev` med i `spring.flyway.locations`, så filen når aldrig en rigtig database. Den tømmer alle tabeller, indsætter rækker med faste id'er (`OVERRIDING SYSTEM VALUE`) og flytter derefter sekvenserne forbi dem. Billedfilerne ligger i `backend/dev-storage/`.

## Tests

Databasetests bruger `@DataJpaTest` med `TestcontainersConfiguration`, som starter en rigtig PostgreSQL 18 med alle migrationer. Hver test rulles tilbage bagefter.

- `ClinicRepositoryTest`: gemmer og henter via repository'et.
- `JournalApiTest`: kalder API'et med MockMvc mod eksempeldataene (`dev`-profilen). Det dækker oversigt, samlet journal, rettelser, fundhistorik og filer.
- `SchemaTest`: tester reglerne i schemaet direkte med SQL. Det dækker cascade-sletning af patienter og `CHECK`-reglerne for brugere og samtykke.
