package journal.model.finding;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import journal.model.FileReference;

/** A kind of finding, e.g. a hard corn, with the icon it is marked with. */
@Entity
public class SymbolType {

	public enum Category {
		SKIN,
		NAIL,
		OTHER
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String name;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Category category;

	@Embedded
	@AttributeOverride(name = "path", column = @Column(name = "icon_path"))
	private FileReference icon;

	protected SymbolType() {}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public Category getCategory() {
		return category;
	}

	public FileReference getIcon() {
		return icon;
	}
}
