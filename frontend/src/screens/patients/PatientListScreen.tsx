import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	FlatList,
	Pressable,
	ScrollView,
	StyleSheet,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { searchPatient } from "../../api/patientAdministration";
import { OrangePillButton } from "../../components/Buttons";
import SearchBar from "../../components/SearchBar";
import Seg from "../../components/Seg";
import { Text } from "../../components/Text";
import { t } from "../../i18n/index";
import type { Id } from "../../types/common";
import type { Patient, PatientFilter } from "../../types/organisation";
import { age, formatDate, fullName } from "../../utils/format";

interface Props {
	clinicId: Id;
	clinicName?: string;
	onOpenPatient?: (patientId: Id) => void;
	onCreatePatient?: () => void;
}

interface PatientListProps {
	data: readonly Patient[];
	onRowPress?: (patient: Patient) => void;
	empty?: ReactNode;
}

type SortOption =
	| "patientsList.sorting.latest"
	| "patientsList.sorting.alphabetical"
	| "patientsList.sorting.birthday";

const SORT_PATIENTS: readonly SortOption[] = [
	"patientsList.sorting.latest",
	"patientsList.sorting.alphabetical",
	"patientsList.sorting.birthday",
];

const LIST_SPACING = StyleSheet.create({
	name: { flex: 2 },
	birthDate: { flex: 1.5 },
	lastNote: { flex: 1.5 },
	findings: { flex: 2 },
	// Wide enough for "Åben journal ›" on one line in every language.
	openNote: { flex: 1, minWidth: 160, alignItems: "flex-end" },
});

/**
 * Sorts patients by name, birth date or latest note.
 *
 * @param arr - The patients.
 * @param sorting - The sort option.
 * @returns A sorted copy.
 */
const sortPatients = (arr: Patient[], sorting: SortOption) => {
	return [...arr].sort((a, b) => {
		switch (sorting) {
			case "patientsList.sorting.alphabetical":
				return fullName(a).localeCompare(fullName(b), "da");
			case "patientsList.sorting.birthday":
				return (a.dateOfBirth || "").localeCompare(b.dateOfBirth || "");
			default:
				return (b.lastActivity || "").localeCompare(a.lastActivity || "");
		}
	});
};

/** List of patients with search and sorting. */
export default function PatientListScreen({
	clinicId,
	clinicName = "Kliniknavn",
	onOpenPatient,
	onCreatePatient,
}: Props) {
	const [filter] = useState<PatientFilter>("all");
	const [sorting, setSorting] = useState<SortOption>(
		"patientsList.sorting.latest",
	);
	const [search, setSearch] = useState<string>("");
	const [rawPatients, setRawPatients] = useState<Patient[]>([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadingError] = useState(false);

	useEffect(() => {
		let cancelled = false;

		/** Fetches the patients that match the search and filter. */
		const loadPromise = async () => {
			setLoading(true);
			setLoadingError(false);
			try {
				const list = await searchPatient(clinicId, search, filter);
				if (!cancelled) setRawPatients(list);
			} catch {
				if (!cancelled) setLoadingError(true);
			} finally {
				if (!cancelled) setLoading(false);
			}
		};
		const timeout = setTimeout(loadPromise, 200);

		return () => {
			cancelled = true;
			clearTimeout(timeout);
		};
	}, [clinicId, filter, search]);

	const patients = useMemo(
		() => sortPatients(rawPatients, sorting),
		[rawPatients, sorting],
	);

	return (
		<View style={styles.screen}>
			<ScrollView style={styles.page}>
				<View style={styles.pageHead}>
					<View>
						<Text style={styles.label}> {clinicName} </Text>
						<Text style={styles.h1}> {t("general.patients")} </Text>
						<Text style={[styles.text, styles.pageSub]}>
							{" "}
							{t("disclaimer.accessFCP")}{" "}
						</Text>
					</View>
					<OrangePillButton
						text={t("patientsList.create_patient")}
						iconName={"plus"}
						onPress={onCreatePatient}
					/>
				</View>
				<View style={styles.card}>
					<View style={[styles.cardHead, { borderBottomWidth: 0 }]}>
						<SearchBar
							placeholderText={t("patientsList.searchPatient")}
							onChangeText={setSearch}
						/>
						<Seg
							options={SORT_PATIENTS}
							label={(key) => t(key)}
							value={sorting}
							onChange={setSorting}
						/>
					</View>
					<View style={styles.pageSub}>
						<PatientList
							data={patients}
							onRowPress={(p) => onOpenPatient?.(p.id)}
							empty={
								loading ? (
									<ActivityIndicator color={colors.accent} />
								) : loadError ? (
									<Text>{t("patientsList.loadingError")}</Text>
								) : (
									<Text>{t("patientsList.empty")}</Text>
								)
							}
						/>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

/** The patient table. */
function PatientList({ data, onRowPress, empty }: PatientListProps) {
	return (
		<View style={[styles.card, { overflow: "hidden" }]}>
			<View style={[styles.patientsListHeader]}>
				<View style={LIST_SPACING.name}>
					<Text style={styles.mutedBold}>
						{t("masterDataCard.name").toLocaleUpperCase()}
					</Text>
				</View>
				<View style={LIST_SPACING.birthDate}>
					<Text style={styles.mutedBold}>
						{t("patientsList.sorting.birthday").toLocaleUpperCase()}
					</Text>
				</View>
				<View style={LIST_SPACING.lastNote}>
					<Text style={styles.mutedBold}>
						{t("patientsList.lastActivity").toLocaleUpperCase()}
					</Text>
				</View>
				<View style={LIST_SPACING.findings}>
					<Text style={styles.mutedBold}>
						{t("patientsList.status").toLocaleUpperCase()}
					</Text>
				</View>
				<View style={LIST_SPACING.openNote} />
			</View>

			<FlatList
				data={data}
				keyExtractor={(p) => String(p.id)}
				scrollEnabled={false}
				ListEmptyComponent={
					<View style={styles.patientsListEmpty}>{empty}</View>
				}
				renderItem={({ item: p }) => (
					<Pressable
						onPress={() => onRowPress?.(p)}
						accessibilityRole="button"
						style={({ hovered }) => [
							styles.patientsListIndex,
							hovered && { backgroundColor: colors.listIndexHover },
						]}
					>
						<View style={[LIST_SPACING.name, { paddingStart: 10 }]}>
							<Text style={styles.h3}>{fullName(p)}</Text>
							<Text style={[styles.small, styles.muted]}>{p.phone}</Text>
						</View>

						<View style={LIST_SPACING.birthDate}>
							{p.dateOfBirth ? (
								<>
									<Text style={styles.text}>{formatDate(p.dateOfBirth)}</Text>
									<Text style={styles.muted}>
										{age(p.dateOfBirth)} {t("patientsList.years")}
									</Text>
								</>
							) : (
								<Text style={styles.muted}>–</Text>
							)}
						</View>

						<View style={LIST_SPACING.lastNote}>
							<Text style={styles.text}>
								{p.lastActivity ? formatDate(p.lastActivity) : "–"}
							</Text>
						</View>

						<View style={LIST_SPACING.findings}>
							<View
								style={[
									styles.chip,
									p.state === "active" ? styles.chipApproved : styles.chipDraft,
									{ alignSelf: "flex-start" },
								]}
							>
								<Text
									style={[
										styles.chipText,
										p.state === "active"
											? styles.chipApprovedText
											: styles.chipDraftText,
									]}
								>
									{p.state === "active"
										? t("patientsList.status.active")
										: t("patientsList.status.pending")}
								</Text>
							</View>
						</View>

						<View style={LIST_SPACING.openNote}>
							<Text
								numberOfLines={1}
								style={[styles.h3, { color: colors.focus, paddingEnd: 10 }]}
							>
								{t("patientsList.openJournal")} ›
							</Text>
						</View>
					</Pressable>
				)}
			/>
		</View>
	);
}
