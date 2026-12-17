-- The date the patient's health data (health entries, natural remedies and other) last changed,
-- shown as "Sidst opdateret" on the health card. NULL until it is first changed.
ALTER TABLE patient ADD COLUMN health_updated_date date;
