import { Pressable, Text, View } from "react-native";


import { HealthCategory, HealthEntry } from "../../types/organisation"
import React from "react";

import { radius, styles } from "../../../styles"
import { iconsSvgs } from "../../../svgIcons"

import EditPatientScreen from "../patients/EditPatientScreen"
import CardTable from "../Components/CardTable"


export default function PatientHealthDataCard() {

  /* Retrive Health data entries */
  let lastChanged: Date = new Date();
  let healthEntires: HealthEntry[] = [{
    id: 0,
    category: "allergy",
    name: "AvAv",
    description: "han har nok ondt",
    important: true
  },
  {
    id: 1,
    category: "diagnosis",
    name: "Prosit",
    description: "Han er nok forkølet",
    important: true
  }
  ];

  // Potentially sort the list before use
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>

        <Text style={styles.h3}>Sundhedsdata</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Rediger" onPress={EditPatientScreen} style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}>
          {iconsSvgs.editPenIcon()}
        </Pressable>
      </View>
      <View style={styles.cardBody}>
        <HealthEntryTable entries={healthEntires} />
      </View>
      <View style={{ paddingLeft: radius.sm }}>
        <Text style={styles.hviewSub}>Sidst opdateret {lastChanged.toLocaleString()} </Text>
      </View>
    </View>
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

function MakeListEntry({ entry }: { entry: HealthEntry }) {

  return (
    <View style={styles.hview}>
      <View key={entry.name} style={styles.hviewItem}>
        <View style={styles.hviewTitleRow}>
          <Text style={[styles.chip, styles.hviewStrong]}>
            {entry.name}
          </Text>
          <AddFlag entry={entry} />

        </View>
        <Text style={[styles.text, styles.hviewSub]}>
          {entry.description}
        </Text>
      </View>
    </View>
  );
}

function MakeListEntryHeader({ children, icon }: { children: string, icon: Function }) {
  return (
    <View style={styles.dtCol}>
      <View style={styles.hlabel}>
        {icon()}
        <Text style={styles.dtText}> {children} </Text>
      </View>
    </View>);

}
