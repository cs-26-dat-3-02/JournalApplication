import { View, Text } from "react-native";
import { styles } from "../../../../styles";

//Stepper
const steps = [
    "Gennemgå",
    "Billeder",
    "Annotering",
    "Beskriv fund",
    "Journaltekst",
  ];
    interface JournalStepperProps {
      currentStep: number;

    }

    export default function JournalStepper ({
      currentStep,
    }: JournalStepperProps) {
  
  return (
   <View style={styles.stepper}>
          {steps.map((step,index) => {
              const stepNumber = index + 1;
              
              const isDone = stepNumber < currentStep;
              const isCurrent = stepNumber === currentStep;

              return (
              <View
                key={step}
                style={[
                  styles.step,
                  isCurrent && styles.stepCurrent,
                ]}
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
                    {isDone ? "✓": stepNumber}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.stepTitle,
                    !isDone && !isCurrent && styles.stepTitleTodo,
                  ]}
                >
                  {step}
                </Text>
              </View>
            );
          })}
        </View>
  );

}