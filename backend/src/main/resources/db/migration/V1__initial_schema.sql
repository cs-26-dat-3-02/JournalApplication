CREATE TABLE clinic (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name             text NOT NULL,
    address          text,
    phone            text,
    logo_path        text,
    retention_period varchar(20) NOT NULL
        CHECK (retention_period IN ('FIVE_YEARS', 'SEVEN_YEARS', 'TEN_YEARS')),
    state            varchar(20) NOT NULL
        CHECK (state IN ('SETUP', 'ACTIVE', 'DEACTIVATED'))
);

CREATE TABLE users (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    clinic_id          bigint REFERENCES clinic (id),
    role               varchar(20) NOT NULL
        CHECK (role IN ('FCP', 'CLINIC_ADMIN', 'SYSTEM_ADMIN')),
    state              varchar(20) NOT NULL
        CHECK (state IN ('ACTIVE', 'INACTIVE')),
    email              text NOT NULL,
    password_hash      text NOT NULL,
    first_name         text NOT NULL,
    last_name          text NOT NULL,
    phone              text,
    address            text,
    date_of_birth      date,
    language           varchar(2) NOT NULL DEFAULT 'DA'
        CHECK (language IN ('DA', 'EN', 'DE')),
    text_size          varchar(20) NOT NULL DEFAULT 'NORMAL'
        CHECK (text_size IN ('NORMAL', 'LARGE', 'EXTRA_LARGE')),
    lock_after_minutes integer CHECK (lock_after_minutes > 0),
    employment_state   varchar(20)
        CHECK (employment_state IN ('EMPLOYED', 'FORMER')),
    employment_start   date,
    employment_end     date,
    organisation       text,

    CHECK ((role = 'SYSTEM_ADMIN') = (clinic_id IS NULL)),
    CHECK (role = 'SYSTEM_ADMIN' OR (employment_state IS NOT NULL AND employment_start IS NOT NULL)),
    CHECK (employment_end IS NULL OR employment_state = 'FORMER')
);

CREATE UNIQUE INDEX users_email_key ON users (lower(email));
CREATE INDEX users_clinic_id_idx ON users (clinic_id);

CREATE TABLE patient (
    id                     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    clinic_id              bigint NOT NULL REFERENCES clinic (id),
    state                  varchar(20) NOT NULL
        CHECK (state IN ('PENDING', 'ACTIVE')),
    created_date           date NOT NULL DEFAULT current_date,
    first_name             text NOT NULL,
    last_name              text,
    phone                  text,
    short_description      text,
    email                  text,
    address                text,
    date_of_birth          date,
    occupation             text,
    natural_remedies       text,
    other                  text,
    consent_date           date,
    consent_signature_path text,
    consent_language       varchar(2)
        CHECK (consent_language IN ('DA', 'EN', 'DE')),

    CHECK (state = 'PENDING' OR (
        consent_date IS NOT NULL
        AND consent_signature_path IS NOT NULL
        AND consent_language IS NOT NULL
    ))
);

CREATE INDEX patient_clinic_id_idx ON patient (clinic_id);

CREATE TABLE health_entry (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id  bigint NOT NULL REFERENCES patient (id) ON DELETE CASCADE,
    category    varchar(20) NOT NULL
        CHECK (category IN ('ALLERGY', 'DIAGNOSIS', 'MEDICATION')),
    name        text NOT NULL,
    description text,
    important   boolean NOT NULL DEFAULT false
);

CREATE INDEX health_entry_patient_id_idx ON health_entry (patient_id);

CREATE TABLE log_entry (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id  bigint NOT NULL REFERENCES patient (id) ON DELETE CASCADE,
    made_by_id  bigint NOT NULL REFERENCES users (id),
    created_at  timestamp NOT NULL DEFAULT now(),
    action      varchar(20) NOT NULL
        CHECK (action IN ('CREATED', 'UPDATED', 'CONSENT_GIVEN', 'EXPORTED')),
    description text
);

CREATE INDEX log_entry_patient_id_idx ON log_entry (patient_id);

CREATE TABLE foot (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id bigint NOT NULL REFERENCES patient (id) ON DELETE CASCADE,
    side       varchar(5) NOT NULL CHECK (side IN ('LEFT', 'RIGHT')),

    UNIQUE (patient_id, side)
);

CREATE TABLE journal_note (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id     bigint NOT NULL REFERENCES patient (id) ON DELETE CASCADE,
    author_id      bigint NOT NULL REFERENCES users (id),
    state          varchar(20) NOT NULL
        CHECK (state IN ('DRAFT', 'APPROVED')),
    created_date   date NOT NULL DEFAULT current_date,
    approved_date  timestamp,
    last_saved     timestamp,
    subjective     text,
    objective      text,
    treatment_plan text,

    CHECK ((state = 'APPROVED') = (approved_date IS NOT NULL))
);

CREATE INDEX journal_note_patient_id_idx ON journal_note (patient_id);
CREATE INDEX journal_note_author_id_idx ON journal_note (author_id);

CREATE TABLE correction (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    journal_note_id bigint NOT NULL REFERENCES journal_note (id) ON DELETE CASCADE,
    made_by_id      bigint NOT NULL REFERENCES users (id),
    created_at      timestamp NOT NULL DEFAULT now(),
    field           varchar(20) NOT NULL
        CHECK (field IN ('SUBJECTIVE', 'OBJECTIVE', 'TREATMENT_PLAN')),
    previous_text   text NOT NULL
);

CREATE INDEX correction_journal_note_id_idx ON correction (journal_note_id);

CREATE TABLE overview_image (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    journal_note_id bigint NOT NULL REFERENCES journal_note (id) ON DELETE CASCADE,
    foot_id         bigint NOT NULL REFERENCES foot (id) ON DELETE CASCADE,
    view            varchar(4) NOT NULL CHECK (view IN ('TOP', 'SOLE')),
    photo_path      text,
    created_at      timestamp NOT NULL DEFAULT now(),

    UNIQUE (journal_note_id, foot_id, view)
);

CREATE INDEX overview_image_foot_id_idx ON overview_image (foot_id);

CREATE TABLE symbol_type (
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name      text NOT NULL UNIQUE,
    category  varchar(20) NOT NULL CHECK (category IN ('SKIN', 'NAIL', 'OTHER')),
    icon_path text
);

CREATE TABLE finding (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    foot_id        bigint NOT NULL REFERENCES foot (id) ON DELETE CASCADE,
    symbol_type_id bigint NOT NULL REFERENCES symbol_type (id),
    state          varchar(20) NOT NULL CHECK (state IN ('ACTIVE', 'RESOLVED')),
    view           varchar(4) NOT NULL CHECK (view IN ('TOP', 'SOLE')),
    placement      text
);

CREATE INDEX finding_foot_id_idx ON finding (foot_id);

CREATE TABLE finding_registration (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    finding_id      bigint NOT NULL REFERENCES finding (id) ON DELETE CASCADE,
    journal_note_id bigint NOT NULL REFERENCES journal_note (id) ON DELETE CASCADE,
    marked_on_id    bigint REFERENCES overview_image (id),
    type            varchar(20) NOT NULL
        CHECK (type IN ('FIRST', 'CONTINUED', 'RESOLVED', 'RECURRED')),
    position_x      double precision,
    position_y      double precision,
    objective       text,
    treatment_plan  text,

    CHECK ((marked_on_id IS NULL) = (position_x IS NULL)),
    CHECK ((position_x IS NULL) = (position_y IS NULL))
);

CREATE INDEX finding_registration_finding_id_idx ON finding_registration (finding_id);
CREATE INDEX finding_registration_journal_note_id_idx ON finding_registration (journal_note_id);

CREATE TABLE close_up_image (
    id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    finding_registration_id bigint NOT NULL REFERENCES finding_registration (id) ON DELETE CASCADE,
    file_path               text NOT NULL,
    created_at              timestamp NOT NULL DEFAULT now()
);

CREATE INDEX close_up_image_finding_registration_id_idx ON close_up_image (finding_registration_id);
