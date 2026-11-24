
import React, { useState, useEffect, useRef } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from "react-native";

import { styles, colors } from "../../../styles";
import JournalStepper from "./components/JournalStepper";
import JournalFooter from "./components/JournalFooter";
import FootImage from "../../components/FootImage";

import { getPatientOverview } from "../../api/patientAdministration";
import { editDraftText } from "../../api/journalAdministration";

import type { PatientOverview, HealthEntry } from "../../types/organisation";
import type { Finding, FindingRegistration } from "../../types/finding";
import type { OverviewImage, Foot } from "../../types/foot";

type Props = {
  noteId: number;
  patientId: number;
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("da-DK");
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString("da-DK", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Reusable card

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

// Overview image from the last consultation

function FootPhoto({
  image,
  foot,
  registrations,
}: {
  image: OverviewImage;
  foot: Foot;
  registrations: FindingRegistration[];
}) {
  const [width, setWidth] = useState(100);

  const markers = registrations
    .filter(
      (registration) =>
        registration.overviewImageId === image.id
    )
    .map((registration) => ({
      key: String(registration.id),
      position: registration.position,
      icon: registration.finding.symbolType.icon,
      resolved: registration.type === "resolved",
    }));

  return (
    <View
      style={localStyles.photoItem}
      onLayout={(event) =>
        setWidth(event.nativeEvent.layout.width)
      }
    >
      <FootImage
        side={foot.side}
        view={image.view}
        photo={image.photo}
        markers={markers}
        width={width}
      />

      <Text style={[styles.text, styles.h3]}>
        {foot.side === "right" ? "Højre fod" : "Venstre fod"}
      </Text>

      <Text style={[styles.text, styles.small, styles.muted]}>
        {image.view === "top" ? "Overside" : "Underside"}
      </Text>
    </View>
  );
}

// Show an active finding

function FindingItem({
  finding,
  registration,
}: {
  finding: Finding;
  registration?: FindingRegistration;
}) {
  return (
    <View style={localStyles.finding}>
      <View style={styles.stack}>
        <Text style={styles.h3}>
          {finding.symbolType.name}
        </Text>

        <Text style={[styles.text, styles.muted]}>
          {finding.placement}
        </Text>

        <Text style={[styles.text, styles.small, styles.muted]}>
          Siden {formatDate(finding.firstRegistered)}
        </Text>

        <View style={styles.divider} />

        <Text style={styles.text}>
          <Text style={{ fontWeight: "700" }}>Sidst: </Text>
          {registration?.objective || "Ingen beskrivelse"}
        </Text>

        <Text style={styles.text}>
          <Text style={{ fontWeight: "700" }}>Plan: </Text>
          {registration?.treatmentPlan || "Ingen plan"}
        </Text>
      </View>
    </View>
  );
}

// Show health data

function HealthDataItem({ item }: { item: HealthEntry }) {
  const categoryLabels = {
    allergy: "Allergi",
    diagnosis: "Diagnose",
    medication: "Medicin",
  };

  return (
    <View style={localStyles.healthItem}>
      <Text style={[styles.text, styles.muted]}>
        {categoryLabels[item.category]}
      </Text>

      <View style={localStyles.healthText}>
        <Text style={styles.h3}>{item.name}</Text>

        <Text style={[styles.text, styles.muted]}>
          {item.description}
        </Text>

        {item.important && (
          <View style={[styles.chip, styles.chipDraft]}>
            <Text
              style={[styles.chipText, styles.chipDraftText]}
            >
              Vigtigt
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

// Main screen

export default function ReviewStepScreen({
  noteId,
  patientId,
}: Props) {
  const [overview, setOverview] =
    useState<PatientOverview | null>(null);

  const [patientDescription, setPatientDescription] =
    useState("");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [lastSaved, setLastSaved] =
    useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const [saveError, setSaveError] =
    useState<string | null>(null);

  const savedText = useRef("");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  // Fetch patient data

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      try {
        setLoading(true);
        setError(null);
        setOverview(null);
        setSaveError(null);
        setSaving(false);

        const result = await getPatientOverview(patientId);

        const currentNote = result.journalHistory.find(
          (note) => note.id === noteId
        );

        if (!currentNote) {
          throw new Error("Journalnotatet blev ikke fundet");
        }

        if (currentNote.state !== "draft") {
          throw new Error("Journalnotatet er ikke en kladde");
        }

        if (cancelled) return;

        savedText.current = currentNote.subjective ?? "";

        setPatientDescription(savedText.current);
        setLastSaved(currentNote.lastSaved ?? null);
        setOverview(result);

      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Kunne ikke hente patientdata"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOverview();

    return () => {
      cancelled = true;
    };
  }, [patientId, noteId]);

  // Automatically save subjective text
// Automatically save subjective text

useEffect(() => {

    if (loading || !overview) return;

    if (patientDescription === savedText.current) return;

    const timeout = setTimeout(async () => {

        setSaving(true);
        setSaveError(null);

        try {
            await editDraftText(
                noteId,
                "subjective",
                patientDescription
            );

            savedText.current = patientDescription;
            setLastSaved(new Date().toISOString());


        } catch (err) {
            setSaveError("Kunne ikke gemme journalteksten");

        } finally {
            setSaving(false);
        }
    }, 800);

    return () => clearTimeout(timeout);

}, [patientDescription, noteId, loading, overview]);
  
  // Loading state

  if (loading) {
    return (
      <View style={localStyles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.text}>
          Henter patientdata...
        </Text>
      </View>
    );
  }

  // Error state

  if (error || !overview) {
    return (
      <View style={localStyles.center}>
        <Text style={styles.h3}>
          Kunne ikke hente patientdata
        </Text>

        <Text style={styles.text}>{error}</Text>
      </View>
    );
  }

  // Find the previous approved consultation

  const previousNotes = overview.journalHistory.filter(
    (note) =>
      note.id !== noteId &&
      note.state === "approved"
  );

  const lastConsultation = previousNotes[0];

  // Find the latest approved registration of a finding

  function getLatestRegistration(
    findingId: number
  ): FindingRegistration | undefined {
    for (const note of previousNotes) {
      const registration = [...note.registrations]
        .reverse()
        .find(
          (registration) =>
            registration.finding.id === findingId
        );

      if (registration) {
        return registration;
      }
    }

    return undefined;
  }

  // Sort overview images

  const sortedImages = [
    ...(lastConsultation?.overviewImages ?? []),
  ].sort((a, b) => {
    function order(image: OverviewImage) {
      const foot = overview?.patient.feet.find(
        (foot) => foot.id === image.footId
      );

      const sideOrder = foot?.side === "right" ? 0 : 2;
      const viewOrder = image.view === "top" ? 0 : 1;

      return sideOrder + viewOrder;
    }

    return order(a) - order(b);
  });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.screen}>
        <View style={styles.page}>

          <JournalStepper currentStep={1} />

          <View style={styles.flowhead}>
            <Text style={styles.h1}>
              Gennemgå sidste konsultation
            </Text>

            <View style={styles.draftState}>
              <View style={[styles.chip, styles.chipDraft]}>
                <Text
                  style={[
                    styles.chipText,
                    styles.chipDraftText,
                  ]}
                >
                  Kladde
                </Text>
              </View>

              <Text style={styles.draftStateText}>
                {saveError
                  ? saveError
                  : saving
                    ? "Gemmer..."
                    : patientDescription !== savedText.current
                      ? "Ikke gemt endnu"
                      : lastSaved
                        ? `Gemt automatisk ${formatTime(lastSaved)}`
                        : "Ikke gemt endnu"}
              </Text>
            </View>
          </View>

          <View style={localStyles.columns}>

            {/* Left column */}

            <View style={localStyles.leftColumn}>
              <Card
                title={
                  lastConsultation
                    ? `Sidste konsultation · ${formatDate(
                        lastConsultation.createdDate
                      )}`
                    : "Sidste konsultation"
                }
                rightText={
                  lastConsultation
                    ? "Åbn notering ›"
                    : undefined
                }
              >
                {lastConsultation ? (
                  <>
                    <View style={localStyles.photos}>
                      {sortedImages.map((image) => {
                        const foot =
                          overview.patient.feet.find(
                            (foot) => foot.id === image.footId
                          );

                        if (!foot) return null;

                        return (
                          <FootPhoto
                            key={image.id}
                            image={image}
                            foot={foot}
                            registrations={
                              lastConsultation.registrations
                            }
                          />
                        );
                      })}
                    </View>

                    <View style={styles.notice}>
                      <Text style={styles.noticeText}>
                        <Text style={styles.noticeStrong}>
                          Plan fra sidst:{" "}
                        </Text>

                        {lastConsultation.treatmentPlan ||
                          "Ingen behandlingsplan"}
                      </Text>
                    </View>
                  </>
                ) : (
                  <Text style={[styles.text, styles.muted]}>
                    Patienten har ingen tidligere
                    godkendte konsultationer.
                  </Text>
                )}
              </Card>

              <Card title="Subjektiv">
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>
                    Patientens egen beskrivelse
                  </Text>

                  <TextInput
                    style={[styles.input, styles.textarea]}
                    multiline
                    value={patientDescription}
                    onChangeText={setPatientDescription}
                    placeholder="Skriv patientens beskrivelse..."
                    placeholderTextColor={colors.textPlaceholder}
                  />

                  <Text style={styles.fieldHint}>
                    Teksten kan rettes igen i trin 5.
                  </Text>
                </View>
              </Card>
            </View>

            {/* Right column */}

            <View style={localStyles.rightColumn}>
              <Card title="Aktive fund">
                {overview.activeFindings.length === 0 ? (
                  <Text style={[styles.text, styles.muted]}>
                    Ingen aktive fund
                  </Text>
                ) : (
                  overview.activeFindings.map((finding) => (
                    <FindingItem
                      key={finding.id}
                      finding={finding}
                      registration={getLatestRegistration(
                        finding.id
                      )}
                    />
                  ))
                )}
              </Card>

              <Card title="Sundhedsdata">
                {overview.patient.healthEntries.length === 0 ? (
                  <Text style={[styles.text, styles.muted]}>
                    Ingen registrerede sundhedsdata
                  </Text>
                ) : (
                  overview.patient.healthEntries.map((item) => (
                    <HealthDataItem
                      key={item.id}
                      item={item}
                    />
                  ))
                )}
              </Card>
            </View>
          </View>
        </View>
      </ScrollView>

      <JournalFooter
        backLabel="Patient"
        skipLabel="Spring til journaltekst"
        nextLabel="Fortsæt til billeder"
        onBack={() => {
          // Navigation back to patient
        }}
        onNext={() => {
          // Navigation to photos
        }}
      />
    </View>
  );
}

const localStyles = {
  center: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  photoItem: {
    flex: 1,
    minWidth: 100,
    gap: 4,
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
