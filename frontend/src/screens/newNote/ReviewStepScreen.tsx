import React from "react";
import {
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { styles, colors } from "../../../styles";


class FootPhoto {
  constructor(
    public id: number,
    public title: string,
    public subtitle: string
  ) {}
}

class Finding {
  constructor(
    public id: number,
    public title: string,
    public location: string,
    public since: string,
    public description: string,
    public plan: string
  ) {}
}

class HealthData {
  constructor(
    public category: string,
    public title: string,
    public description: string,
    public important: boolean
  ) {}
}

class Consultation {
  constructor(
    public date: string,
    public photos: FootPhoto[],
    public plan: string,
    public patientDescription: string,
    public findings: Finding[],
    public healthData: HealthData[]
  ) {}
}

// HARDCODED DATA


const consultation = new Consultation(
  "12.09.2026",

  [
    new FootPhoto(1, "Højre fod", "Overside"),
    new FootPhoto(2, "Højre fod", "Underside"),
    new FootPhoto(3, "Venstre fod", "Overside"),
    new FootPhoto(4, "Venstre fod", "Underside"),
  ],

  "Kontrol af negl ved næste konsultation. Beskæring af hård hud efter behov.",

  "Højre storetå generer kun lidt i lukkede sko. Patienten har fået en øm plet på ydersiden af højre lilletå.",

  [
    new Finding(
      1,
      "Nedgroet negl",
      "Højre storetå · medialt",
      "02.08.2026",
      "Ingen synlig inflammation, let ømhed.",
      "Kontrol ved næste konsultation."
    ),
    new Finding(
      2,
      "Hård hud",
      "Højre hæl",
      "02.08.2026",
      "Hård hud reduceret efter tidligere behandling.",
      "Beskæring efter behov."
    ),
  ],

  [
    new HealthData(
      "Cave",
      "Bistik",
      "Anafylaktisk reaktion. Har adrenalinen med.",
      true
    ),
    new HealthData(
      "Cave",
      "Pollen",
      "Høfeber om foråret.",
      false
    ),
    new HealthData(
      "Kroniske diagnoser",
      "Diabetes mellitus type 2",
      "Tabletbehandlet siden 2015. Nedsat følesans.",
      true
    ),
  ]
);


function Card({
  title,
  children,
  rightText,
}: {
  title: string;
  children: React.ReactNode;
  rightText?: string;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.h3}>{title}</Text>
        {rightText && (
          <Text style={styles.linkBtn}>{rightText}</Text>
        )}
      </View>

      <View style={styles.cardBody}>
        {children}
      </View>
    </View>
  );
}


function FootPhotoPlaceholder({ photo }: { photo: FootPhoto }) {
  return (
    <View style={localStyles.photoItem}>
      <View style={localStyles.photoPlaceholder}>
        <Text style={[styles.text, styles.muted]}>
          Intet billede
        </Text>
      </View>

      <Text style={[styles.text, styles.h3]}>
        {photo.title}
      </Text>

      <Text style={[styles.text, styles.small, styles.muted]}>
        {photo.subtitle}
      </Text>
    </View>
  );
}

// Show the active findings

function FindingItem({ finding }: { finding: Finding }) {
  return (
    <View style={localStyles.finding}>
      <View style={styles.stack}>
        <Text style={styles.h3}>{finding.title}</Text>

        <Text style={[styles.text, styles.muted]}>
          {finding.location}
        </Text>

        <Text style={[styles.text, styles.small, styles.muted]}>
          Siden {finding.since}
        </Text>

        <View style={styles.divider} />

        <Text style={styles.text}>
          <Text style={{ fontWeight: "700" }}>Sidst: </Text>
          {finding.description}
        </Text>

        <Text style={styles.text}>
          <Text style={{ fontWeight: "700" }}>Plan: </Text>
          {finding.plan}
        </Text>
      </View>
    </View>
  );
}

// Showing healthdata

function HealthDataItem({ item }: { item: HealthData }) {
  return (
    <View style={localStyles.healthItem}>
      <Text style={[styles.text, styles.muted]}>
        {item.category}
      </Text>

      <View style={localStyles.healthText}>
        <Text style={styles.h3}>{item.title}</Text>

        <Text style={[styles.text, styles.muted]}>
          {item.description}
        </Text>

        {item.important && (
          <View style={[styles.chip, styles.chipDraft]}>
            <Text style={[styles.chipText, styles.chipDraftText]}>
              Vigtigt
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

//components

export default function ReviewStepScreen() {
  console.log("ReviewStepScreen bliver indlæst!");

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.page}>

        {/* The steps */}

        <View style={styles.stepper}>
          {["Gennemgå", "Billeder", "Annotering", "Beskriv fund", "Journaltekst"].map(
            (step, index) => (
              <View
                key={step}
                style={[
                  styles.step,
                  index === 0 && styles.stepCurrent,
                ]}
              >
                <View
                  style={[
                    styles.stepNum,
                    index === 0 && styles.stepNumCurrent,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepNumText,
                      index === 0 && styles.stepNumTextCurrent,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.stepTitle,
                    index !== 0 && styles.stepTitleTodo,
                  ]}
                >
                  {step}
                </Text>
              </View>
            )
          )}
        </View>

        <View style={styles.flowhead}>
          <Text style={styles.h1}>
            Gennemgå sidste konsultation
          </Text>

          <View style={styles.draftState}>
            <View style={[styles.chip, styles.chipDraft]}>
              <Text style={[styles.chipText, styles.chipDraftText]}>
                Kladde
              </Text>
            </View>

            <Text style={styles.draftStateText}>
              Gemt automatisk 10:42
            </Text>
          </View>
        </View>

        <View style={localStyles.columns}>

          {/* left column */}

          <View style={localStyles.leftColumn}>

            <Card
              title={`Sidste konsultation · ${consultation.date}`}
              rightText="Åbn notering ›"
            >
              <View style={localStyles.photos}>
                {consultation.photos.map((photo) => (
                  <FootPhotoPlaceholder
                    key={photo.id}
                    photo={photo}
                  />
                ))}
              </View>

              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  <Text style={styles.noticeStrong}>
                    Plan fra sidst:{" "}
                  </Text>
                  {consultation.plan}
                </Text>
              </View>
            </Card>

            <Card title="Subjektiv">
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>
                  Patientens egen beskrivelse
                </Text>

                <TextInput
                  style={[styles.input, styles.textarea]}
                  multiline
                  defaultValue={consultation.patientDescription}
                  placeholder="Skriv patientens beskrivelse..."
                  placeholderTextColor={colors.textPlaceholder}
                />

                <Text style={styles.fieldHint}>
                  Teksten kan rettes igen i journalen.
                </Text>
              </View>
            </Card>

          </View>

          {/* right column */}

          <View style={localStyles.rightColumn}>

            <Card title="Aktive fund">
              {consultation.findings.map((finding) => (
                <FindingItem
                  key={finding.id}
                  finding={finding}
                />
              ))}
            </Card>

            <Card title="Sundhedsdata">
              {consultation.healthData.map((item, index) => (
                <HealthDataItem
                  key={index}
                  item={item}
                />
              ))}
            </Card>

          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const localStyles = {
  photoItem: {
    flex: 1,
    minWidth: 100,
  },
  photoPlaceholder: {
    height: 150,
    backgroundColor: colors.surfaceNeutral,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 8,
  },
  photos: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 12,
  },
  columns: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 16,
  },
  leftColumn: {
    flex: 1.5,
    gap: 16,
  },
  rightColumn: {
    flex: 1,
    gap: 16,
  },
  finding: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  healthItem: {
    flexDirection: "row" as const,
    gap: 12,
  },
  healthText: {
    flex: 1,
    gap: 6,
  },
};