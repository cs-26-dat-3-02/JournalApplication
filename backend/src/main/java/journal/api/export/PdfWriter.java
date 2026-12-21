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
 *
 * <p>A PDF has no concept of lines or flowing text; everything is drawn at a coordinate. This class
 * keeps track of {@code y}, the height it has reached. PDF coordinates start at the bottom of the page,
 * so {@code y} gets smaller as the page fills up.
 */
final class PdfWriter implements AutoCloseable {

	/** Page margin on all four sides, in PDF points (1 pt = 1/72 inch, so ~18 mm). */
	private static final float MARGIN = 50;
	/** Printable width across an A4 page, after left and right margins (2 * MARGIN). */
	private static final float WIDTH = PDRectangle.A4.getWidth() - 2 * MARGIN;
	/** Maximum image height in pt (~35% of an A4 page), so one photo does not fill a page. */
	private static final float MAX_IMAGE_HEIGHT = 300;
	/** Minimum space in pt for a heading and a couple of lines, so it is not left alone at the bottom. */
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
		// 18 pt bold title with 8 pt spacing below.
		write(text, bold, 18, 8);
	}

	/**
	 * Writes the heading of a section, on a new page if it would otherwise end up alone at the
	 * bottom.
	 *
	 * @param text the heading
	 */
	void heading(String text) throws IOException {
		// 12 pt breathing room above a new section.
		y -= 12;
		ensure(KEEP_WITH_NEXT);
		// 14 pt section heading with 6 pt spacing below.
		write(text, bold, 14, 6);
	}

	/**
	 * Writes the heading of an item in a section, e.g. a journal note or a finding.
	 *
	 * @param text the heading
	 */
	void subheading(String text) throws IOException {
		// 4 pt spacing above an item heading.
		y -= 4;
		ensure(KEEP_WITH_NEXT);
		// 11 pt subheading with 2 pt spacing below.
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
		// 10 pt body text with 3 pt spacing after the paragraph.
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
		// Cap scale at 1 so small images (e.g. signatures) are not enlarged and blurred.
		float scale = Math.min(1, Math.min(WIDTH / image.getWidth(), MAX_IMAGE_HEIGHT / image.getHeight()));
		float width = image.getWidth() * scale;
		float height = image.getHeight() * scale;
		ensure(height);
		content.drawImage(image, MARGIN, y - height, width, height);
		// 6 pt gap below the image.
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

	/** Draws text line by line and moves {@code y} down, with {@code after} points of space at the end. */
	private void write(String text, PDFont font, float size, float after) throws IOException {
		// Line height at 1.3x the font size (30% spacing between baselines).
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

	/** Starts a new page if there is less than {@code height} left on this one. */
	private void ensure(float height) throws IOException {
		if (y - height < MARGIN) {
			newPage();
		}
	}

	/** Ends the current page and continues at the top of a new one. */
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
		// Limit -1 preserves trailing empty lines instead of discarding them.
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

	/** The width of the text in points, used to decide where a line must break. */
	private static float width(String text, PDFont font, float size) throws IOException {
		// PDFBox reports string width in 1/1000ths of a font unit (1000 = 1 em).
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
