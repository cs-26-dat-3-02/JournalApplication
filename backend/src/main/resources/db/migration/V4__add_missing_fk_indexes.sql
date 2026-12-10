-- Add the remaining foreign key indexes documented in docs/database.md.
CREATE INDEX idx_log_entry_made_by ON log_entry (made_by_id);
CREATE INDEX idx_correction_made_by ON correction (made_by_id);
CREATE INDEX idx_finding_symbol_type ON finding (symbol_type_id);
CREATE INDEX idx_finding_registration_marked_on ON finding_registration (marked_on_id);
