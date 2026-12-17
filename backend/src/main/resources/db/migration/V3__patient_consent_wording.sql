-- The wording shown when consent was given. Older signatures have no saved wording.
ALTER TABLE patient ADD COLUMN consent_wording text;
