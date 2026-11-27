import React, {useEffect, useState} from "react";
import { Text, View, ScrollView, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { styles } from "../../../styles";
import JournalStepper from "./components/JournalStepper";
import JournalFooter from "./components/JournalFooter";
import FootPhotoCard from "./components/FootPhotoCard";
import type { FileReference, Id, View as FootView} from "../../types/common";
import type { Side } from  "../../types/foot";
import { getPatientOverview } from "../../api/patientAdministration";
import { uploadPrimaryImage } from "../../api/journalAdministration";

type Props = {
  noteId: number;
  patientId: number;
};

export default function ImagesStepScreen({patientId, noteId,}: Props) {
	const [photos, setPhotos] = useState<{
		rightTop: FileReference | null;
		rightSole: FileReference | null;
		leftSole: FileReference | null;
		leftTop: FileReference | null;
	}>({
		rightTop: null,
		rightSole: null,
		leftTop: null,
		leftSole: null,
	});

	const [footIds, setFootids] = useState<{
		right: Id;
		left: Id;
	} | null>(null);

	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		async function loadImages() {
			try {
				setLoading(true);
				setError(null);

				const overview = await getPatientOverview(patientId);

				const currentNote = overview.journalHistory.find((note) => note.id === noteId);

			if(!currentNote) {
				throw new Error("Journalnotatet blev ikke fundet");
			}

			const rightFoot = overview.patient.feet.find((foot) => foot.side === "right");
			const leftFoot = overview.patient.feet.find((foot) => foot.side === "left");

			if (!rightFoot || !leftFoot) {
				throw new Error("Patientens foddata kunne ikke findes")
			} 

			const images = currentNote.overviewImages;

			if(cancelled) return;

			setFootids({
				right: rightFoot.id,
				left: leftFoot.id,
			});

			setPhotos({
				rightTop: images.find((image) =>
					image.footId === rightFoot.id &&
					image.view === "top"
				)?.photo ?? null,
					
				rightSole: images.find((image) =>
					image.footId === rightFoot.id &&
					image.view === "sole"
				)?.photo ?? null,

				leftTop: images.find((image) =>
					image.footId === leftFoot.id &&
					image.view === "top")?.photo ?? null,

				leftSole: images.find((image) =>
					image.footId === leftFoot.id &&
					image.view === "sole")?.photo ?? null,
			});
		} catch (err) {
			if (!cancelled) {
				setError(
					err instanceof Error ? err.message : "Kunne ikke hente billeder");
			}
		} finally {
			if (!cancelled) {
				setLoading(false);
			}
		}
	}
	loadImages();

	return () => {cancelled = true;};

}, [patientId,noteId]);

	const photosTaken = Object.values(photos).filter(
    (photo) => photo != null).length;

	const drawingsUsed = 4 - photosTaken;
	const infotext = `${photosTaken} fotos • ${drawingsUsed} med fodgrafik`;

	//Camera function will be implemented later
	const takePhoto = (position: keyof typeof photos) => {
		Alert.alert(
			"Tag billede",
			`Kamerafunktionen tilføjes senere ${position}.`
		);
	};

	const useDrawing = async (position: keyof typeof photos) => {
		if (!footIds) return;

		const side: Side = position.startsWith("right")
			? "right"
			: "left";

		const view: FootView = position.endsWith("Top")
			? "top"
			: "sole";
		
		try {
			const updatedImage = await uploadPrimaryImage(
				noteId,
				footIds[side],
				view,
				null
			);

			setPhotos((previous) => ({
			...previous,
			[position]: updatedImage.photo,
		}));
		} catch (err) {
			Alert.alert(
				"Fejl",
				"Kunne ikke skifte til fodgrafik."
			);
		}
		
	};
	
if(loading) {
	return (
		<View style={localStyles.center}>
			<ActivityIndicator size="large"/>
			<Text style={styles.text}>
				Henter billeder...
			</Text>
		</View>
	);
}

if(error) {
	return (
		<View style={localStyles.center}>
			<Text style={styles.h3}>
				Kunne ikke hente billeder
			</Text>
			<Text style={styles.text}>
				{error}
			</Text>
		</View>
	);
}


	const renderFoot = (side: Side, title: string) => {
const isRight = side === "right";

  const topPosition = isRight ? "rightTop" : "leftTop";
  const solePosition = isRight ? "rightSole" : "leftSole";
 
  return (
    <View style={[styles.card, localStyles.footCard]}>
      <View style={localStyles.footHeader}>
        <Text style={styles.h2}>{title}</Text>
      </View>

      <View style={localStyles.photoRow}>
        <FootPhotoCard
          side={side}
          view="top"
          title="Overside"
          photo={photos[topPosition]}
          onTakePhoto={() => takePhoto(topPosition)}
          onUseDrawing={() => useDrawing(topPosition)}
        />

        <FootPhotoCard
          side={side}
          view="sole"
          title="Underside"
          photo={photos[solePosition]}
          onTakePhoto={() => takePhoto(solePosition)}
          onUseDrawing={() => useDrawing(solePosition)}
        />
      </View>
    </View>
  );
};

		return (
			<View style={{flex: 1}}>

			<ScrollView style={styles.screen}
				contentContainerStyle={localStyles.scrollContent}
				>
			  <View style={styles.page}>
		
				{/* The stepper */}
			   <JournalStepper currentStep={2} />


			   <View style={localStyles.header}>
				<Text style={styles.h1}>
					Foto eller fodgrafik
				</Text>
				<Text style={styles.text}>
					Vælg for hver side af foden, om du vil tage et foto eller markere på fodgrafikken.
				</Text>
			   </View>
			   
			   <View style={localStyles.feetRow}>
				{renderFoot("right", "Højre fod")}
				{renderFoot("left", "Venstre fod")}
				</View>
			</View>
			</ScrollView>


				{/* Footer */}

			   <JournalFooter
			   backLabel="Gennemgå"
			   infoText= {infotext}
			   skipLabel="Spring til journaltekst"
			   nextLabel="Fortsæt til annotering"
			   onBack={() => {
				Alert.alert(
					"Tilbage",
					"Tilbage trin tilføjes senere.")
				}}
				onNext={() => {
				Alert.alert(
					"Næste trin",
					"Næste trin tilføjes senere.")
				}}
				/>
				</View>
				);
			}

const localStyles = StyleSheet.create({
	scrollContent: {
		paddingBottom: 140,
	},

	header: {
		gap: 10,
		marginBottom: 24,
	},

	photoRow: {
		flexDirection: "row",
		gap: 16,
	},

	feetRow: {
		flexDirection: "row",
		gap: 28,
		alignItems: "stretch",
	},
	
	footCard: {
		flex: 1,
		minWidth: 0,
		padding: 30,
		paddingHorizontal: 20,
	},

	footHeader: {
		alignItems: "flex-start",
		justifyContent: "flex-start",
		marginBottom: 16,

	},

	center: {
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
		gap: 12,
	}
});
