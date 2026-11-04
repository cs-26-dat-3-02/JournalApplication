import { Pressable, Text, View } from "react-native";


import { HealthCategory, HealthEntry } from "../../types/organisation"
import React from "react";

import { styles } from "../../../styles"
import { iconsSvgs } from "../../../svgIcons"

import EditPatientScreen from "../patients/EditPatientScreen"
import CardTable from "../components/CardTable"
import { H2, H3 } from "../components/HTML"

import { Card, CardHead, CardBody, CardFoot } from "../components/Card"




export default function PatientHealthDataCard({ healthEntires, lastChanged }: { healthEntires: HealthEntry[], lastChanged: Date | string }) {

  // Potentially sort the list before use
  return (
    <Card>

      <CardHead>
        <H2>Sundhedsdata</H2>
        <Pressable accessibilityRole="button" accessibilityLabel="Rediger" onPress={EditPatientScreen} style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}>
          {iconsSvgs.editPenIcon()}
        </Pressable>
      </CardHead>

      <CardBody>
        <HealthEntryTable entries={healthEntires} />
      </CardBody>


      <CardFoot>
        <Text style={[styles.cardPad, styles.hviewSub]}>Sidst opdateret {lastChanged.toLocaleString()} </Text>
      </CardFoot>
    </Card>
  );
}

function HealthEntryTable({ entries }: { entries: HealthEntry[] }) {
  let labels: React.JSX.Element[] = new Array(0);
  let items: React.JSX.Element[] = new Array(0);

  labels.push(MakeLabel(iconsSvgs.caveIcon, "Cave"));
  items.push(MakeItem(entries, "allergy"));

  labels.push(MakeLabel(iconsSvgs.diagIcon, "Kroniske Diagnoser"));
  items.push(MakeItem(entries, "diagnosis"));

  labels.push(MakeLabel(iconsSvgs.medicationIcon, "Medicin"));
  items.push(MakeItem(entries, "medication"));


  return (<CardTable items={items} labels={labels} />);
}

function MakeLabel(svg: Function, label: String) {
  return (
    <View style={styles.dtCol}>
      <View style={styles.hlabel}>
        {svg()}
        <Text style={styles.dtText}> {label} </Text>
      </View>
    </View>);
}

function MakeItem(entries: HealthEntry[], category: HealthCategory): React.JSX.Element {
  return (<View>
    {entries.map((e) => {
      if (e.category == category) return (
        <View key={e.name} style={styles.hview}>
          <View key={e.name} style={styles.hviewItem}>
            <View style={styles.hviewTitleRow}>
              <Text style={styles.hviewStrong}>
                {e.name}
              </Text>
              <AddFlag entry={e} />

            </View>
            <Text style={[styles.text, styles.hviewSub]}>
              {e.description}
            </Text>
          </View>
        </View>)

    })}
  </View>);
}
function AddFlag({ entry }: { entry: HealthEntry }) {

  if (entry.important)
    return (<View style={[styles.chip, styles.chipActive, styles.hviewChip]}>
      {iconsSvgs.flagIcon()}
      <Text style={[styles.chipText, styles.chipActiveText, styles.hviewChipText]}>
        Vigtig
      </Text>
    </View>);


  return null;
}