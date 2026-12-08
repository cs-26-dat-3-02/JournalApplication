package journal;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import javax.imageio.ImageIO;

/** Small real images for tests that upload or export files. */
public final class TestImages {

	private TestImages() {}

	/** A 20×10 PNG, the size of a tiny signature. */
	public static byte[] png() {
		// Minimal 20x10 canvas with one blue pixel at (5, 5) so the PNG is valid and non-blank.
		BufferedImage image = new BufferedImage(20, 10, BufferedImage.TYPE_INT_RGB);
		image.setRGB(5, 5, Color.BLUE.getRGB());
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		try {
			ImageIO.write(image, "png", out);
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		return out.toByteArray();
	}
}
