package journal.model.organisation;

import java.util.List;
import journal.model.journal.Correction;
import journal.model.journal.JournalNote;

/** A practitioner's drafts, recent notes and corrections. Planned, not in use yet. */
public record Activity(List<JournalNote> drafts, List<JournalNote> recentNotes, List<Correction> corrections) {}
