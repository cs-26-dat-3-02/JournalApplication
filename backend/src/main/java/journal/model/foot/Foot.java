package journal.model.foot;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import java.util.ArrayList;
import java.util.List;
import journal.model.View;
import journal.model.finding.Finding;

/** One of a patient's feet. Every finding belongs to a foot. */
@Entity
public class Foot {

	public enum Side {
		LEFT,
		RIGHT
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Side side;

	@OneToMany(mappedBy = "foot")
	private List<Finding> findings = new ArrayList<>();

	protected Foot() {}

	public Foot(Side side) {
		this.side = side;
	}

	public Long getId() {
		return id;
	}

	public Side getSide() {
		return side;
	}

	/** All findings on the foot, also resolved ones. */
	public List<Finding> getFindings() {
		return List.copyOf(findings);
	}

	/** The active findings seen from {@code view}. */
	public List<Finding> getActiveFindings(View view) {
		return findings.stream()
				.filter(f -> f.getState() == Finding.State.ACTIVE && f.getView() == view)
				.toList();
	}
}
