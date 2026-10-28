import { Pressable, StyleSheet, Text, View } from "react-native";


import { HealthEntry } from "../../types/organisation"
import React from "react";

import { styles, shadows, radius, colors } from "../../../styles"
import { iconsSvgs } from "../../../svgIcons"

import EditPatientScreen from "../patients/EditPatientScreen"
import { FlatList } from "react-native/types_generated/Libraries/Animated/AnimatedExports";



export default function PatientHealthDataCard() {

  /* Retrive Health data entries */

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

        <Text style={styles.h2}>Sundhedsdata</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Rediger" onPress={EditPatientScreen} style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}>
          {iconsSvgs.editPenIcon()}
        </Pressable>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.dl}>
          <View style={styles.dlRow}>
            <MakeListEntryHeader icon={iconsSvgs.caveIcon}>
              Cave
            </MakeListEntryHeader>
            <View style={styles.ddBlock}>
              {healthEntires.map(e => {
                if (e.category == "allergy")
                  return (<MakeListEntry key={e.id} entry={e} />);
              })}
            </View>
          </View>
          <View style={styles.dlRow}>
            <MakeListEntryHeader icon={iconsSvgs.diagIcon}>
              Cave
            </MakeListEntryHeader>
            <View style={styles.ddBlock}>
              {healthEntires.map(e => {
                if (e.category == "diagnosis")
                  return (<MakeListEntry key={e.id} entry={e} />);
              })}
            </View>
          </View>
          <View style={styles.dlRow}>
            <MakeListEntryHeader icon={iconsSvgs.medicationIcon}>
              Cave
            </MakeListEntryHeader>
            <View style={styles.ddBlock}>
              {healthEntires.map(e => {
                if (e.category == "medication")
                  return (<MakeListEntry key={e.id} entry={e} />);
              })}
            </View>
          </View>
        </View>
        {/*
          <dl style={styles.dl}>
            <dt><span style={styles.hlabel}>{iconsSvgs.caveIcon()} Cave</span></dt><dd>
              <ul style={styles.hview}>
                {healthEntires.map((e, i) => {
                  if (e.category == "allergy")
                    return (<li><Text style={styles.hviewStrong}> {e.name} </Text> {AddFlag(e)} <span> {e.description}</span></li>);
                })}
              </ul></dd>

          </dl> */}

      </View>
    </View>
  );
}


function AddFlag(entry: HealthEntry) {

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
          {AddFlag(entry)}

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
