package journal.api.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

/**
 * Writes a simple A4 document from top to bottom: headings, text and images, with line wrapping
 * and new pages as needed.
 */
final class PdfWriter implements AutoCloseable {

	private static final float MARGIN = 50;
	private static final float WIDTH = PDRectangle.A4.getWidth() - 2 * MARGIN;
	private static final float MAX_IMAGE_HEIGHT = 300;
	/** Room for a heading and a couple of lines, so a heading is not left alone at the bottom. */
	private static final float KEEP_WITH_NEXT = 60;

	private final PDDocument document = new PDDocument();
	private final PDFont regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
	private final PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
	private PDPageContentStream content;
	private float y;

	PdfWriter() throws IOException {
		newPage();
	}

	void title(String text) throws IOException {
		write(text, bold, 18, 8);
	}

	void heading(String text) throws IOException {
		y -= 12;
		ensure(KEEP_WITH_NEXT);
		write(text, bold, 14, 6);
	}

	void subheading(String text) throws IOException {
		y -= 4;
		ensure(KEEP_WITH_NEXT);
		write(text, bold, 11, 2);
	}

	/** Writes "label: value", or nothing if the value is empty. */
	void field(String label, Object value) throws IOException {
		if (value != null && !value.toString().isBlank()) {
			paragraph(label + ": " + value);
		}
	}

	void paragraph(String text) throws IOException {
		write(text, regular, 10, 3);
	}

	/** Draws an image scaled to the page width, or a note if it cannot be read. */
	void image(byte[] bytes, String name) throws IOException {
		PDImageXObject image;
		try {
			image = PDImageXObject.createFromByteArray(document, bytes, name);
		} catch (IOException | IllegalArgumentException e) {
			paragraph("[Billedet " + name + " kunne ikke læses]");
			return;
		}
		float scale = Math.min(1, Math.min(WIDTH / image.getWidth(), MAX_IMAGE_HEIGHT / image.getHeight()));
		float width = image.getWidth() * scale;
		float height = image.getHeight() * scale;
		ensure(height);
		content.drawImage(image, MARGIN, y - height, width, height);
		y -= height + 6;
	}

	byte[] finish() throws IOException {
		content.close();
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		document.save(out);
		return out.toByteArray();
	}

	@Override
	public void close() throws IOException {
		document.close();
	}

	private void write(String text, PDFont font, float size, float after) throws IOException {
		float leading = size * 1.3f;
		for (String line : wrap(encodable(text, font), font, size)) {
			ensure(leading);
			content.beginText();
			content.setFont(font, size);
			content.newLineAtOffset(MARGIN, y - size);
			content.showText(line);
			content.endText();
			y -= leading;
		}
		y -= after;
	}

	private void ensure(float height) throws IOException {
		if (y - height < MARGIN) {
			newPage();
		}
	}

	private void newPage() throws IOException {
		if (content != null) {
			content.close();
		}
		PDPage page = new PDPage(PDRectangle.A4);
		document.addPage(page);
		content = new PDPageContentStream(document, page);
		y = page.getMediaBox().getHeight() - MARGIN;
	}

	/** Splits the text into lines that fit the page; a word too long for a line is broken. */
	private static List<String> wrap(String text, PDFont font, float size) throws IOException {
		List<String> lines = new ArrayList<>();
		for (String paragraph : text.split("\n", -1)) {
			StringBuilder line = new StringBuilder();
			for (String word : paragraph.split(" ")) {
				String candidate = line.isEmpty() ? word : line + " " + word;
				if (width(candidate, font, size) <= WIDTH) {
					line = new StringBuilder(candidate);
					continue;
				}
				if (!line.isEmpty()) {
					lines.add(line.toString());
				}
				line = new StringBuilder();
				for (char c : word.toCharArray()) {
					if (width(line.toString() + c, font, size) > WIDTH) {
						lines.add(line.toString());
						line = new StringBuilder();
					}
					line.append(c);
				}
			}
			lines.add(line.toString());
		}
		return lines;
	}

	private static float width(String text, PDFont font, float size) throws IOException {
		return font.getStringWidth(text) / 1000 * size;
	}

	/**
	 * The text with characters the font cannot show replaced by '?'. The standard fonts cover
	 * Danish and German letters, but not e.g. emoji, which would otherwise stop the export.
	 */
	private static String encodable(String text, PDFont font) {
		StringBuilder result = new StringBuilder();
		text.replace("\r\n", "\n").replace('\t', ' ').codePoints().forEach(c -> {
			String s = Character.toString(c);
			try {
				font.encode(s);
				result.append(s);
			} catch (IOException | IllegalArgumentException e) {
				result.append(c == '\n' ? "\n" : "?");
			}
		});
		return result.toString();
	}
}
