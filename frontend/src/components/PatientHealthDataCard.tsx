import React, { createElement } from "react";
import { Pressable, Text, View } from "react-native";

import {
  HealthCategory,
  HealthEntry,
  PatientOverview,
} from "../types/organisation";

import { t } from "../i18n/index"

import { styles } from "../../styles"
import { iconsSvgs } from "../../svgIcons"

import EditPatientScreen from "../screens/patients/EditPatientScreen"
import { CardTable } from "./CardTable"
import { H2 } from "./HTML"

import { Card, CardHead, CardBody, CardFoot } from "./Card"

type HealthCategoryEX = HealthCategory | "natural" | "other";

interface Props {
  overview: PatientOverview,
  onEdit?: () => void,
}


interface Category {
  category: HealthCategoryEX,
  label: string,
  icon: () => React.JSX.Element,
}

const TableHeaders: Category[] = [
  { category: "allergy", label: t("generic.allergies"), icon: iconsSvgs.caveIcon },
  { category: "diagnosis", label: t("generic.diagnoses"), icon: iconsSvgs.diagIcon },
  { category: "medication", label: t("generic.medication"), icon: iconsSvgs.medicationIcon },
  { category: "natural", label: t("generic.naturalMedication"), icon: () => (<></>) },
  { category: "other", label: t("generic.other"), icon: () => (<></>) },
]


export function PatientHealthDataCard({ overview, onEdit }: Props) {
  const { healthEntries, lastActivity } = overview.patient;

  return (
    <Card>
      <CardHead>
        <H2>Sundhedsdata</H2>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("patientHealthCard.editData")}
          onPress={onEdit}
          disabled={!onEdit}
          hitSlop={8}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        >
          {iconsSvgs.editPenIcon()}
        </Pressable>
      </CardHead>

      <CardBody>
        <HealthEntryTable entries={healthEntries} />
      </CardBody>

      <CardFoot>
        <Text style={[styles.cardPad, styles.hviewSub]}>
          {t("patientHealthCard.latestActivity")} {lastActivity}
        </Text>
      </CardFoot>
    </Card>
  );
}

function HealthEntryTable({ entries }: { entries: HealthEntry[] }) {
  const labels = TableHeaders.map((s) => (
    <HealthLabel key={s.category} icon={s.icon} label={s.label} />
  ));

  const items = TableHeaders.map((s) => (
    <HealthItems
      key={s.category}
      entries={entries.filter((e) => e.category === s.category)}
    />
  ));

  return (<CardTable items={items} labels={labels} />);
}

function HealthLabel({ icon, label }: { icon: () => React.JSX.Element, label: string }) {
  return (
    <View style={styles.dtCol}>
      <View style={styles.hlabel}>
        {icon()}
        <Text style={styles.dtText}> {label} </Text>
      </View>
    </View>
  );
}

function HealthItems({ entries }: { entries: HealthEntry[] }) {
  if (entries.length === 0) {
    return (
      <View style={styles.hview}>
        <Text style={[styles.text, styles.hviewSub]}>Ingen registreringer</Text>
      </View>
    );
  }

  return (
    <View>
      {entries.map((e) => (
        <View key={`${e.category}-${e.name}`} style={styles.hview}>
          <View style={styles.hviewItem}>
            <View style={styles.hviewTitleRow}>
              <Text style={styles.hviewStrong}>{e.name}</Text>
              {e.important && <ImportantFlag />}
            </View>
            {!!e.description && (
              <Text style={[styles.text, styles.hviewSub]}>{e.description}</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

function ImportantFlag() {
  return (
    <View style={[styles.chip, styles.chipActive, styles.hviewChip]}>
      {iconsSvgs.flagIcon()}
      <Text style={[styles.chipText, styles.chipActiveText, styles.hviewChipText]}>
        Vigtig
      </Text>
    </View>
  );
}
