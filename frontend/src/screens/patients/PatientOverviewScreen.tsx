import { Text, View, ScrollView, Pressable } from "react-native"

import { patientPlaceholder } from "../../Placeholders/Patients"

import PatientHealthDataCard from "../components/PatientHealthDataCard"

import { Patient } from "../../types/organisation"
import { Avatar } from "../components/Avatar"
import React from "react";
import { styles } from "../../../styles"
import { iconsSvgs } from "../../../svgIcons"

import { getPatientOverview } from "../../api/patientAdministration"
import { PatientOverview } from "../../types/organisation"

export default async function PatientOverviewScreen() {

	/* Retrive Patient data*/

	let patient: PatientOverview = await getPatientOverview(0);

	let x = 72;
	const AppBar = ({ }) => {
		return (<Text> Hello </Text>);
	}


	return (
		<View style={{ flex: 1 }}>
			<AppBar />
			<ScrollView contentContainerStyle={styles.page}>
				{	/*Patient Header */}
				<PatientHeader patient={patient.patient} />


				{/*Left side Cards*/}
				<PatientHealthDataCard healthEntires={patient.patient.healthEntries} lastChanged={patient.patient.lastActivity} />

			</ScrollView>
		</View>
	);
}


function PatientHeader({ patient }: { patient: Patient }) {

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