package journal.model.organisation;

import java.time.LocalDate;

public class FootCarePractitioner extends Person {

	public enum EmploymentState {
		EMPLOYED,
		FORMER
	}

	private EmploymentState employmentState;
	private LocalDate employmentStart;
	private LocalDate employmentEnd;
	private UserAccount account;

	public void terminateEmployment(LocalDate date) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public Activity getActivity() {
		throw new UnsupportedOperationException("Not implemented");
	}
}
