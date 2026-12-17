-- Example data for local development, loaded only by the dev profile (application-dev.properties).
-- Flyway re-runs this file whenever it changes, and it starts by emptying every table,
-- so anything created by hand in a dev database is wiped at that point.

TRUNCATE clinic, users, patient, health_entry, log_entry, foot, journal_note, correction,
    overview_image, symbol_type, finding, finding_registration, close_up_image
    RESTART IDENTITY CASCADE;

INSERT INTO clinic (id, name, address, phone, retention_years, state) OVERRIDING SYSTEM VALUE VALUES
    (1, 'Fodklinikken', 'Hovedgaden 1, 8000 Aarhus C', '86 12 34 56', 5, 'ACTIVE');

-- The password is not-a-real-hash
INSERT INTO users (id, clinic_id, role, state, email, password_hash, first_name, last_name, phone,
    date_of_birth, employment_state, employment_start) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'CLINIC_ADMIN', 'ACTIVE', 'bruger@kliniknavn.dk', '$2a$14$uYbRQ.Elyxgd0g3KYpR0cODCWCRrkbHV8aB6ig8g98QLsBP9UjroW', 'Bruger', 'Brugersen',
        '21 34 56 78', '1981-05-14', 'EMPLOYED', '2019-02-01');

-- System administrator for the system settings page (#31). Logs in with system@innowell.dk / Test1234!
-- A system administrator belongs to no clinic, so clinic_id is NULL.
INSERT INTO users (id, clinic_id, role, state, email, password_hash, first_name, last_name)
    OVERRIDING SYSTEM VALUE VALUES
    (2, NULL, 'SYSTEM_ADMIN', 'ACTIVE', 'system@innowell.dk',
        '$2a$10$cR.8GF6Ib7JRHgiyMKJKQ.2QqRRg4yP66/rIfPocxJJ9JvjYhkA1e', 'System', 'Systemsen');

INSERT INTO patient (id, clinic_id, state, created_date, first_name, last_name, phone, email, address,
    date_of_birth, occupation, natural_remedies, other, consent_date, consent_signature_path, consent_language,
    health_updated_date)
    OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'ACTIVE', '2026-08-02', 'Test', 'Testesen', '97 12 34 56', 'test@testesen.dk', 'Testvej 1, 1234 By',
        '1937-10-20', 'Pensionist', 'Ingen', 'Bruger indlægssåler i hverdagssko', '2026-08-02',
        'consents/1.png', 'DA', '2026-08-02');

INSERT INTO health_entry (patient_id, category, name, description, important) VALUES
    (1, 'ALLERGY', 'Bistik', 'Anafylaktisk reaktion. Har adrenalinpen med.', true),
    (1, 'ALLERGY', 'Pollen', 'Høfeber om foråret.', false),
    (1, 'DIAGNOSIS', 'Diabetes mellitus type 2', 'Tabletbehandlet siden 2015. Nedsat blodcirkulation i fødderne.', true),
    (1, 'MEDICATION', 'Hjertemagnyl 75 mg', 'Blodfortyndende – øget blødning ved beskæring.', true),
    (1, 'MEDICATION', 'Metformin 500 mg', '2 gange dagligt.', false);

INSERT INTO foot (id, patient_id, side) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'RIGHT'),
    (2, 1, 'LEFT');

INSERT INTO symbol_type (id, name, category, icon_path) OVERRIDING SYSTEM VALUE VALUES
    (1, 'Nedgroet negl', 'NAIL', 'symbols/nedgroet-negl.svg'),
    (2, 'Hård hud', 'SKIN', 'symbols/hard-hud.svg'),
    (3, 'Revne / fissur', 'SKIN', 'symbols/revne.svg'),
    (4, 'Hård ligtorn', 'SKIN', 'symbols/hard-ligtorn.svg');

INSERT INTO journal_note (id, patient_id, author_id, state, created_date, approved_date, last_saved,
    subjective, objective, treatment_plan) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 1, 'APPROVED', '2026-08-02', '2026-08-02 11:20', '2026-08-02 11:20',
        'Ømhed i højre storetå ved gang i lukkede sko gennem ca. 3 uger. Tør hud på hælene.',
        'Højre storetå: medialt nedgroet negl med rødme og let hævelse, ingen pus. Højre hæl: fortykket hård hud, ca. 3 × 4 cm. Venstre hæl: overfladisk revne uden blødning.',
        'Neglen aflastes med tamponade. Hård hud reduceres med skalpel. Revnen behandles med fed creme 2 gange dagligt. Kontrol om 2–3 uger.'),
    (2, 1, 1, 'APPROVED', '2026-09-12', '2026-09-12 14:32', '2026-09-12 14:32',
        'Ingen smerter i hverdagen, kun lidt ømhed i nye sko. Hælene er ikke længere ømme.',
        'Højre storetå: ingen synlig inflammation, let ømhed lateralt. Højre hæl: hård hud reduceret efter tidligere behandling. Venstre hæl: revnen er helet.',
        'Kontrol af negl ved næste konsultation. Beskæring af hård hud efter behov. Fugtighedscreme på hælene dagligt.'),
    (3, 1, 1, 'APPROVED', '2026-10-09', '2026-10-09 11:04', '2026-10-09 11:04',
        'Højre storetå generer kun lidt i lukkede sko. Har fået en øm plet på ydersiden af højre lilletå efter at have gået i nye sko.',
        E'• Nedgroet negl, højre storetå: Let rødme medialt, ingen hævelse. Neglen vokser frit.\n• Hård ligtorn, højre lilletå lateralt: Ca. 4 mm hård ligtorn med tryksmerte.',
        E'• Nedgroet negl: Fortsat aflastning, kontrol om 4 uger.\n• Hård ligtorn: Ligtorn fjernet, aflastende ring påsat. Rådgivet om bredere fodtøj.'),
    (4, 1, 1, 'DRAFT', '2026-10-28', NULL, '2026-10-28 09:41',
        'Ligtornen på højre lilletå er ikke kommet igen.', NULL, NULL);

INSERT INTO correction (journal_note_id, made_by_id, created_at, field, previous_text) VALUES
    (2, 1, '2026-09-13 09:12', 'TREATMENT_PLAN',
        'Kontrol af negl ved næste konsultation. Beskæring af hård hud efter behov.');

-- photo_path is empty until the camera flow exists; the app then shows the foot drawing.
INSERT INTO overview_image (id, journal_note_id, foot_id, view, created_at) OVERRIDING SYSTEM VALUE VALUES
    (11, 1, 1, 'TOP', '2026-08-02 10:40'),
    (12, 1, 1, 'SOLE', '2026-08-02 10:41'),
    (13, 1, 2, 'SOLE', '2026-08-02 10:42'),
    (21, 2, 1, 'TOP', '2026-09-12 13:50'),
    (22, 2, 1, 'SOLE', '2026-09-12 13:51'),
    (23, 2, 2, 'SOLE', '2026-09-12 13:52'),
    (31, 3, 1, 'TOP', '2026-10-09 10:30'),
    -- The draft gets an empty slot per foot and view, like a note started in the app.
    (41, 4, 1, 'TOP', '2026-10-28 09:30'),
    (42, 4, 1, 'SOLE', '2026-10-28 09:30'),
    (43, 4, 2, 'TOP', '2026-10-28 09:30'),
    (44, 4, 2, 'SOLE', '2026-10-28 09:30');

INSERT INTO finding (id, foot_id, symbol_type_id, state, view, placement) OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 1, 'ACTIVE', 'TOP', 'Højre storetå · medialt'),
    (2, 1, 2, 'ACTIVE', 'SOLE', 'Højre hæl'),
    (3, 2, 3, 'RESOLVED', 'SOLE', 'Venstre hæl'),
    (4, 1, 4, 'ACTIVE', 'TOP', 'Højre lilletå · lateralt');

INSERT INTO finding_registration (id, finding_id, journal_note_id, marked_on_id, type, position_x, position_y,
    objective, treatment_plan) OVERRIDING SYSTEM VALUE VALUES
    (101, 1, 1, 11, 'FIRST', 0.62, 0.848,
        'Medialt nedgroet negl med rødme og let hævelse. Ingen pus.', 'Aflastning med tamponade. Kontrol om 2–3 uger.'),
    (102, 2, 1, 12, 'FIRST', 0.57, 0.82,
        'Fortykket hård hud på hælen, ca. 3 × 4 cm.', 'Hård hud reduceres med skalpel. Fugtighedscreme dagligt.'),
    (103, 3, 1, 13, 'FIRST', 0.42, 0.82,
        'Overfladisk revne på hælen, ingen blødning.', 'Fed creme 2 gange dagligt.'),
    (201, 1, 2, 21, 'CONTINUED', 0.62, 0.848,
        'Ingen synlig inflammation, let ømhed lateralt.', 'Kontrol ved næste konsultation.'),
    (202, 2, 2, 22, 'CONTINUED', 0.57, 0.82,
        'Hård hud reduceret efter tidligere behandling.', 'Beskæring af hård hud efter behov.'),
    (203, 3, 2, 23, 'RESOLVED', 0.42, 0.82,
        'Revnen er helet.', 'Ingen yderligere behandling.'),
    (301, 1, 3, 31, 'CONTINUED', 0.62, 0.848,
        'Let rødme medialt, ingen hævelse. Neglen vokser frit.', 'Fortsat aflastning, kontrol om 4 uger.'),
    (302, 4, 3, 31, 'FIRST', 0.3, 0.757,
        'Ca. 4 mm hård ligtorn med tryksmerte.', 'Ligtorn fjernet, aflastende ring påsat. Rådgivet om bredere fodtøj.');

-- Files are in backend/dev-storage/closeups/.
INSERT INTO close_up_image (finding_registration_id, file_path, created_at) VALUES
    (301, 'closeups/301-1.jpg', '2026-10-09 10:34'),
    (301, 'closeups/301-2.jpg', '2026-10-09 10:35'),
    (302, 'closeups/302-1.jpg', '2026-10-09 10:37');

-- Rows above use fixed ids, so move each identity past them before the app inserts new rows.
DO $$
DECLARE
    t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['clinic', 'users', 'patient', 'foot', 'symbol_type', 'journal_note',
            'overview_image', 'finding', 'finding_registration'] LOOP
        EXECUTE format('SELECT setval(pg_get_serial_sequence(%L, ''id''), (SELECT max(id) FROM %I))', t, t);
    END LOOP;
END
$$;
