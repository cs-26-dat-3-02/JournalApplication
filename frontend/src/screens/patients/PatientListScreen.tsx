import { type ReactNode, useEffect, useState } from "react";
import {
	ActivityIndicator,
	FlatList,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import AppHeader from "../../components/AppHeader";
import { OrangePillButton } from "../../components/Buttons";
import SearchBar from "../../components/SearchBar";
import Seg from "../../components/Seg";
import { type TextKey, t } from "../../i18n/index";

// import { patientApi } from ???

interface Patient {
	id: string;
	name: string;
	phone: string;
	birthDate: string;
	age: number;
	lastNote: string;
	activeFindings: number;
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
	openNote: { flex: 1, alignItems: "flex-end" },
});

const samplePatients: Patient[] = [
	{
		id: "1",
		name: "Test Testesen",
		phone: "97 12 34 56",
		birthDate: "20.10.1937",
		age: 88,
		lastNote: "12.09.2026",
		activeFindings: 2,
	},
	{
		id: "2",
		name: "Anna Hansen",
		phone: "12 34 56 78",
		birthDate: "03.04.1971",
		age: 55,
		lastNote: "01.11.2026",
		activeFindings: 0,
	},
	{
		id: "3",
		name: "Mikkel Jensen",
		phone: "23 45 67 89",
		birthDate: "15.08.1990",
		age: 36,
		lastNote: "20.11.2026",
		activeFindings: 1,
	},
];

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
				return a.name.localeCompare(b.name);
			case "patientsList.sorting.birthday":
				return a.birthDate.localeCompare(b.birthDate);
			default:
				return a.lastNote.localeCompare(b.lastNote);
		}
	});
};

/**
 * Placeholder for a patient's age.
 *
 * @param birthDate - The birth date.
 * @returns Always `10` for now.
 */
const getAge = (birthDate: string) => {
	// TODO: Complete function when correct patient data format is returned
	void birthDate;
	return 10;
};

/**
 * Placeholder for loading patients. Returns sample data for now.
 *
 * @param _search - The search text.
 * @param _filter - The filter.
 * @param _sort - The sort option.
 * @returns The sample patients.
 */
const fetchPatientsData = async (
	_search: string,
	_filter: TextKey,
	_sort: SortOption,
): Promise<Patient[]> => {
	return samplePatients;
};

/**
 * Placeholder for opening a patient's page. Does nothing yet.
 *
 * @param _p - The patient.
 */
const goToPatientPage = (_p: Patient) => {
	// TODO: Forward client to client page
};

/** List of patients with search and sorting. */
export default function PatientListScreen() {
	const ClinicName = "Kliniknavn";

	const [filter] = useState<TextKey>("patientsList.filter.all");
	const [sorting, setSorting] = useState<SortOption>(
		"patientsList.sorting.latest",
	);
	const [search, setSearch] = useState<string>("");
	const [patients, setPatients] = useState<Patient[]>([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadingError] = useState(false);

	useEffect(() => {
		let cancelled = false;

		/** Loads and sorts the patients. */
		const loadPromise = async () => {
			setLoading(true);
			setLoadingError(false);
			try {
				const list = await fetchPatientsData(search, filter, sorting);
				if (!cancelled) setPatients(sortPatients(list, sorting));
			} catch (e) {
				console.log(e);
				if (!cancelled) setLoadingError(true);
			} finally {
				if (!cancelled) setLoading(false);
			}
		};
		const timeout = setTimeout(loadPromise, 250);

		return () => {
			cancelled = true;
			clearTimeout(timeout);
		};
	}, [filter, search, sorting]);

	return (
		<View style={styles.screen}>
			<AppHeader
				clinicName={ClinicName}
				firstName="Bruger"
				lastName="Brugersen"
				userRole="clinicAdmin"
				onHomePress={() => console.log("hjem")}
				onSettingsPress={() => console.log("indstillinger")}
				onMenuSelect={(item) => console.log(item)}
			/>
			<ScrollView style={styles.page}>
				<View style={styles.pageHead}>
					<View>
						<Text style={styles.label}> {ClinicName} </Text>
						<Text style={styles.h1}> {t("general.patients")} </Text>
						<Text style={[styles.text, styles.pageSub]}>
							{" "}
							{t("disclaimer.accessFCP")}{" "}
						</Text>
					</View>
					<OrangePillButton
						text={t("patientsList.create_patient")}
						iconName={"plus"}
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
						{/*TODO: Dropdown menu here */}
					</View>
					<View style={styles.pageSub}>
						<PatientList
							data={patients}
							onRowPress={goToPatientPage}
							empty={
								loading ? (
									<ActivityIndicator />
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
					<Text style={styles.mutedBold}>NAVN</Text>
				</View>
				<View style={LIST_SPACING.birthDate}>
					<Text style={styles.mutedBold}>FØDSELSDATO</Text>
				</View>
				<View style={LIST_SPACING.lastNote}>
					<Text style={styles.mutedBold}>SENESTE NOTERING</Text>
				</View>
				<View style={LIST_SPACING.findings}>
					<Text style={styles.mutedBold}>AKTIVE FUND</Text>
				</View>
				<View style={LIST_SPACING.openNote} />
			</View>

			<FlatList
				data={data}
				keyExtractor={(p) => p.id}
				scrollEnabled={false}
				ListEmptyComponent={
					<View style={styles.patientsListEmpty}>{empty}</View>
				}
				renderItem={({ item: p }) => (
					<Pressable
						onPress={() => onRowPress?.(p)}
						style={({ hovered }) => [
							styles.patientsListIndex,
							hovered && { backgroundColor: colors.listIndexHover },
						]}
					>
						<View style={[LIST_SPACING.name, { paddingStart: 10 }]}>
							<Text style={styles.h3}>{p.name}</Text>
							<Text style={[styles.small, styles.muted]}>{p.phone}</Text>
						</View>

						<View style={LIST_SPACING.birthDate}>
							<Text style={styles.text}>{p.birthDate}</Text>
							<Text style={styles.muted}>
								{getAge(p.birthDate)} {t("patientsList.years")}
							</Text>
						</View>

						<View style={LIST_SPACING.lastNote}>
							<Text style={styles.text}>{p.lastNote}</Text>
						</View>

						<View style={LIST_SPACING.findings}>
							<Text style={styles.muted}>
								{p.activeFindings} {t("patientsList.active")}
							</Text>
						</View>

						<View style={LIST_SPACING.openNote}>
							<Text
								style={[styles.h3, { color: colors.focus, paddingEnd: 10 }]}
							>
								{" "}
								{t("patientsList.openJournal")} ›
							</Text>
						</View>
					</Pressable>
				)}
			/>
		</View>
	);
}
