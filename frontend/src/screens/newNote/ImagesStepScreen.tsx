import React, {useState} from "react";
import { Text, View, ScrollView, StyleSheet, Alert } from "react-native";
import { styles } from "../../../styles";
import JournalStepper from "./components/JournalStepper";
import JournalFooter from "./components/JournalFooter";
import FootPhotoCard from "./components/FootPhotoCard";
import type { FileReference } from "../../types/common";
import type { Side } from  "../../types/foot";


export default function ImagesStepScreen() {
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

	const useDrawing = (position: keyof typeof photos) => {
		setPhotos((previous) => ({
			...previous,
			[position]: null
		}));
	};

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

	}
});
