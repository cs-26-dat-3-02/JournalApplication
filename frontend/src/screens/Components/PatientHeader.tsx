import { Text, View, Pressable } from "react-native"
import { Patient } from "../../types/organisation"
import { styles } from "../../../styles"
import { iconsSvgs } from "../../../svgIcons"

import { Avatar } from "./Avatar"



export function PatientHeader({ patient }: { patient: Patient }) {

  const Meta = ({ icon, text }: { icon: React.JSX.Element, text: string }) => {

    return (
      <Text style={styles.patientMetaText}>{icon} {text}</Text>
    )

  }

  return (
    <View style={styles.patientbar}>
      <Avatar firstname={patient.firstName} lastname={patient.lastName} />
      <View style={{ flex: 1, minWidth: 200 }}>
        <Text style={styles.patientName}>{patient.firstName} {patient.lastName}</Text>
        <View style={styles.patientMeta}>
          <Meta icon={iconsSvgs.calenderIcon()} text={`${patient.dateOfBirth} · ${CalculateAge("WIP")}`} />
          <Meta icon={iconsSvgs.shieldIcon()} text={`Samtykke givet ${patient.consentDate}`} />
        </View>
        <View style={styles.patientMeta}>
          {patient.healthEntries.map((e, i) => {
            switch (e.category) {
              case "allergy":
                return (
                  <View style={styles.cave} key={i}>
                    {iconsSvgs.caveIcon()}
                    <Text style={styles.caveText}> {e.name}</Text>
                  </View>
                );

              case "diagnosis":
                return (
                  <View style={styles.cave} key={i}>
                    {iconsSvgs.diagIcon()}
                    <Text style={styles.caveText}> {e.name}</Text>
                  </View>
                );

              case "medication":
                return (
                  <View style={styles.cave} key={i}>
                    {iconsSvgs.medicationIcon()}
                    <Text style={styles.caveText}>
                      {e.name}</Text>
                  </View>
                );

              default:
                return (null)
            }

          })
          }
        </View>
      </View>
      <View style={styles.btn}>
        <Pressable style={({ pressed }) => [styles.btn]}>
          {iconsSvgs.plusIcon()}
          <Text style={styles.btnXlText}>  Ny Notering </Text>
        </Pressable>
      </View>
    </View>
  )
}

function CalculateAge(age: string): string {
  return "WIP"
}