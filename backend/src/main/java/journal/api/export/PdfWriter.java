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

	/**
	 * Writes the document's title.
	 *
	 * @param text the title
	 */
	void title(String text) throws IOException {
		write(text, bold, 18, 8);
	}

	/**
	 * Writes the heading of a section, on a new page if it would otherwise end up alone at the
	 * bottom.
	 *
	 * @param text the heading
	 */
	void heading(String text) throws IOException {
		y -= 12;
		ensure(KEEP_WITH_NEXT);
		write(text, bold, 14, 6);
	}

	/**
	 * Writes the heading of an item in a section, e.g. a journal note or a finding.
	 *
	 * @param text the heading
	 */
	void subheading(String text) throws IOException {
		y -= 4;
		ensure(KEEP_WITH_NEXT);
		write(text, bold, 11, 2);
	}

	/**
	 * Writes "label: value", or nothing if the value is empty, so empty fields take no room.
	 *
	 * @param label the field's name
	 * @param value the value, written with {@code toString}; may be {@code null}
	 */
	void field(String label, Object value) throws IOException {
		if (value != null && !value.toString().isBlank()) {
			paragraph(label + ": " + value);
		}
	}

	/**
	 * Writes plain text, wrapped to the page width. Line breaks in the text are kept.
	 *
	 * @param text the text
	 */
	void paragraph(String text) throws IOException {
		write(text, regular, 10, 3);
	}

	/**
	 * Draws an image, scaled down to fit the page width and a maximum height.
	 *
	 * @param bytes the image's content
	 * @param name the file name, which PDFBox uses to tell the image type
	 * @return {@code false} if the image cannot be read, so the caller can write a note instead
	 */
	boolean image(byte[] bytes, String name) throws IOException {
		PDImageXObject image;
		try {
			image = PDImageXObject.createFromByteArray(document, bytes, name);
		} catch (IOException | IllegalArgumentException e) {
			return false;
		}
		float scale = Math.min(1, Math.min(WIDTH / image.getWidth(), MAX_IMAGE_HEIGHT / image.getHeight()));
		float width = image.getWidth() * scale;
		float height = image.getHeight() * scale;
		ensure(height);
		content.drawImage(image, MARGIN, y - height, width, height);
		y -= height + 6;
		return true;
	}

	/**
	 * Ends the document. Nothing can be written afterwards.
	 *
	 * @return the PDF's bytes
	 */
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
