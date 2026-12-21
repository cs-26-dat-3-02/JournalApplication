package journal.api.export;

import java.io.IOException;
import java.util.Set;
import journal.api.export.PersonalDataExport.ExportFile;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.model.organisation.Patient;

/**
 * Strategy for packaging a patient's rendered personal-data PDF into a downloadable
 * {@link ExportFile} (such as a standalone PDF or a ZIP archive with original images).
 *
 * <p>This is the Strategy pattern. Spring gives {@link PersonalDataExport} every implementation that
 * is a {@code @Component}, and it picks the one whose {@link #format()} was asked for. A new format
 * needs a constant in {@link ExportFormat} and a class here, but no change to {@code
 * PersonalDataExport}.
 */
public interface ExportFormatStrategy {

	/** The export format handled by this strategy. */
	ExportFormat format();

	/**
	 * Packages the exported document into the strategy's output format.
	 *
	 * @param baseName file name without extension, e.g. {@code persondata-1-2026-12-11}
	 * @param pdf the rendered personal-data PDF bytes
	 * @param patient the patient being exported
	 * @param contents the parts selected for export
	 * @return the downloadable export file with name, content type and bytes
	 * @throws IOException if packaging fails
	 */
	ExportFile export(String baseName, byte[] pdf, Patient patient, Set<ExportContent> contents) throws IOException;
}
