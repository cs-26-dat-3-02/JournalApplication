package journal.api.export;

import java.util.Set;
import journal.api.export.PersonalDataExport.ExportFile;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.model.organisation.Patient;
import org.springframework.stereotype.Component;

/** Export strategy that returns the rendered personal-data document directly as a PDF. */
@Component
public class PdfExportStrategy implements ExportFormatStrategy {

	@Override
	public ExportFormat format() {
		return ExportFormat.PDF;
	}

	@Override
	public ExportFile export(String baseName, byte[] pdf, Patient patient, Set<ExportContent> contents) {
		return new ExportFile(baseName + ".pdf", "application/pdf", pdf);
	}
}
