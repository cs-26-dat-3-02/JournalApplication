import {Text, View, ScrollView, Pressable, FlatList, StyleSheet, ActivityIndicator} from "react-native";
import { styles , radius, colors } from "../../../styles";
import { t, TextKey } from "../../i18n/index";
import {OrangePillButton} from "../../components/Buttons";
import SearchBar from "../../components/SearchBar";
import Seg from "../../components/Seg"
import {ReactNode, useEffect, useLayoutEffect, useMemo, useState} from "react";
// import { patientApi } from ???


interface Props {
}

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


const LIST_SPACING = StyleSheet.create({
	name: {flex: 2, textAlign: "left"},
	birthDate: {flex: 1.5, textAlign: "left"},
	lastNote: {flex: 1.5, textAlign: "left"},
	findings: {flex: 2, textAlign: "left"},
	openNote: {flex: 1, alignItems: "flex-end"},
})


const samplePatients: Patient[] = [
	{id: "1", name: "Test Testesen", phone: "97 12 34 56", birthDate: "20.10.1937", age: 88, lastNote: "12.09.2026", activeFindings: 2},
	{id: "2", name: "Anna Hansen", phone: "12 34 56 78", birthDate: "03.04.1971", age: 55, lastNote: "01.11.2026", activeFindings: 0},
	{id: "3", name: "Mikkel Jensen", phone: "23 45 67 89", birthDate: "15.08.1990", age: 36, lastNote: "20.11.2026", activeFindings: 1},
];


const sortPatients = (arr: Patient[], sorting: number) => {
	return [...arr].sort((a, b) => {
		switch(sorting) {
			case 1: return a.name.localeCompare(b.name)
			case 2: return a.birthDate.localeCompare(b.birthDate)
			default: return a.lastNote.localeCompare(b.lastNote)
		}
	})
}

const getAge = (birthDate: string) => {
	// TODO: Complete function when correct patient data format is returned
	return 10
}

const fetchPatientsData = async (search: string, filter: number, sort: number): Promise<Patient[]> => {
	return samplePatients
}

const goToPatientPage = (p: Patient)=> {
	// TODO: Foward client to client page
}


export default function PatientListScreen({}: Props) {
	const SORT_PATIENTS: readonly TextKey[] = [
		"patientsList.sorting.latest",
		"patientsList.sorting.alphabetical",
		"patientsList.sorting.birthday"
	]
	const FILTER_PATIENTS: readonly TextKey[] = [
		"patientsList.filter.all",
		"patientsList.filter.drafts"
	]
	const CLINIC_NAME = "Kliniknanvn"

	const [filter, setFilter] = useState(0);
	const [sorting, setSorting] = useState(0) // for dropdown menu options
	const [search, setSearch] = useState<string>("")
	const [patients, setPatients] = useState<Patient[]>([])
	const [loading, setLoading] = useState(true)
	const [loadError, setLoadingError] = useState(false)


	useEffect(() => {
		let cancelled = false;

		const loadPromise = async () => {
			setLoading(true);
			setLoadingError(false);
			try {
				const list = await fetchPatientsData(search, filter, sorting);
				if (!cancelled) setPatients(sortPatients(list, sorting));
			} catch(e) {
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
	}, [filter, search, sorting])

	return (
		<View style={styles.screen}>
			<ScrollView style={styles.page}>
				<View style={styles.pageHead}>
					<View>
						<Text style={styles.label}> {CLINIC_NAME} </Text>
						<Text style={styles.h1}> {t("general.patients")} </Text>
						<Text style={[styles.text, styles.pageSub]}> {t("disclaimer.accessFCP")} </Text>
					</View>
					<OrangePillButton text={t("patientsList.create_patient")} iconName={"plus"}/>
				</View>
				<View style={styles.card}>
					<View style={styles.cardHead}>
						<SearchBar
							placeholderText={t("patientsList.searchPatient")}
							onChangeText={setSearch}
						/>
						<Seg
							options={SORT_PATIENTS}
							label={(key) => t(SORT_PATIENTS[key])}
							value={filter}
							onChange={setFilter}
						/>
						{/*TODO: Dropdown menu here */}
					</View>
					<View style={styles.pageSub}>
						<PatientList
							data={patients}
							onRowPress={goToPatientPage}
							empty={
								loading ? <ActivityIndicator />
									: loadError ? <Text>{t("patientsList.loadingError")}</Text>
										: <Text>{t("patientsList.empty")}</Text>
							}
						/>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

function PatientList({data, onRowPress, empty}: PatientListProps) {
	return (
		<View style={[styles.card, {overflow: "hidden"}]}>
			<View style={[styles.patientsListHeader]}>
				<View style={LIST_SPACING.name}><Text style={styles.mutedBold}>NAVN</Text></View>
				<View style={LIST_SPACING.birthDate}><Text style={styles.mutedBold}>FØDSELSDATO</Text></View>
				<View style={LIST_SPACING.lastNote}><Text style={styles.mutedBold}>SENESTE NOTERING</Text></View>
				<View style={LIST_SPACING.findings}><Text style={styles.mutedBold}>AKTIVE FUND</Text></View>
				<View style={LIST_SPACING.openNote} />
			</View>

			<FlatList
				data={data}
				keyExtractor={(p) => p.id}
				scrollEnabled={false}
				ListEmptyComponent={<View style={styles.patientsListEmpty}>{empty}</View>}
				renderItem={({item: p, index}) => (
					<Pressable
						onPress={() => onRowPress?.(p)}
						style={({hovered}: any) => [
							styles.patientsListIndex,
							hovered && {backgroundColor: colors.listIndexHover},
						]}
					>
						<View style={[LIST_SPACING.name, {paddingStart: 10}]}>
							<Text style={styles.h3}>{p.name}</Text>
							<Text style={[styles.small, styles.muted]}>{p.phone}</Text>
						</View>

						<View style={LIST_SPACING.birthDate}>
							<Text style={styles.text}>{p.birthDate}</Text>
							<Text style={styles.muted}>{getAge(p.birthDate)} {t("patientsList.years")}</Text>
						</View>

						<View style={LIST_SPACING.lastNote}>
							<Text style={styles.text}>{p.lastNote}</Text>
						</View>

						<View style={LIST_SPACING.findings}>
							<Text style={styles.muted}>{p.activeFindings} {t("patientsList.active")}</Text>
						</View>

						<View style={LIST_SPACING.openNote}>
							<Text style={[styles.h3, {color: colors.focus, paddingEnd: 10}]}> {t("patientsList.openJournal")} ›</Text>
						</View>
					</Pressable>
				)}
			/>
		</View>
	);
}
