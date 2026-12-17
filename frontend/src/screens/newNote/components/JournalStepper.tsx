// Reusable step indicator for the journal note workflow.
// Displays completed, current, and upcoming steps, and lets the practitioner jump between them.

import { Pressable, View } from "react-native";
import { styles } from "../../../../styles";
import { Text } from "../../../components/Text";
import { t, useLanguage } from "../../../i18n";

const steps = [
	"newNote.review",
	"note.images",
	"newNote.annotation",
	"newNote.describeFindings",
	"newNote.journalText",
] as const;
interface JournalStepperProps {
	// The currently active step.
	currentStep: number;
	// Called when the practitioner selects a step.
	onStepPress?: (step: number) => void;
}

/** Shows the steps of the note flow and which one you are on. */
export default function JournalStepper({
	currentStep,
	onStepPress,
}: JournalStepperProps) {
	useLanguage();
	return (
		<View style={styles.stepper}>
			{steps.map((step, index) => {
				const stepNumber = index + 1;

				// Determine whether the step is completed, current, or upcoming.
				const isDone = stepNumber < currentStep;
				const isCurrent = stepNumber === currentStep;

				return (
					<Pressable
						key={step}
						onPress={() => onStepPress?.(stepNumber)}
						disabled={isCurrent || !onStepPress}
						accessibilityRole="button"
						accessibilityState={{
							selected: isCurrent,
							disabled: isCurrent || !onStepPress,
						}}
						style={[styles.step, isCurrent && styles.stepCurrent]}
					>
						<View
							style={[
								styles.stepNum,
								isDone && styles.stepNumDone,
								isCurrent && styles.stepNumCurrent,
							]}
						>
							<Text
								style={[
									styles.stepNumText,
									isDone && styles.stepNumTextDone,
									isCurrent && styles.stepNumTextCurrent,
								]}
							>
								{isDone ? "✓" : stepNumber}
							</Text>
						</View>

						<Text
							style={[
								styles.stepTitle,
								!isDone && !isCurrent && styles.stepTitleTodo,
							]}
						>
							{t(step)}
						</Text>
					</Pressable>
				);
			})}
		</View>
	);
}
