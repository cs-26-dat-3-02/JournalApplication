// The second step of creating a journal note.
// Allows the practitioner to choose between photos and foot drawings for the top and sole of each foot.
// Photos are captured using the device's camera and uploaded to the backend.
// The overview images are saved to the current draft for later annotation

import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Platform,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { styles } from "../../../styles";
import { uploadPrimaryImage } from "../../api/journalAdministration";
import { getPatientOverview } from "../../api/patientAdministration";
import StatusMessage from "../../components/StatusMessage";
import { t, tn } from "../../i18n";
import type {
	FileReference,
	View as FootView,
	Id,
	ImageFile,
} from "../../types/common";
import type { Side } from "../../types/foot";
import FootPhotoCard from "./components/FootPhotoCard";
import JournalFooter from "./components/JournalFooter";
import JournalStepper from "./components/JournalStepper";

type Props = {
	noteId: number;
	patientId: number;
	onBack?: () => void;
	onNext?: () => void;
	onSkip?: () => void;
	onStepPress?: (step: number) => void;
};

/** Step 2: choose a photo or the foot drawing for each side of each foot. */
export default function ImagesStepScreen({
	patientId,
	noteId,
	onBack,
	onNext,
	onSkip,
	onStepPress,
}: Props) {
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
	const [actionError, setActionError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		/** Loads the photos already saved in the note. */
		async function loadImages() {
			try {
				setLoading(true);
				setError(null);

				const overview = await getPatientOverview(patientId);

				const currentNote = overview.journalHistory.find(
					(note) => note.id === noteId,
				);

				if (!currentNote) {
					throw new Error("Journalnotatet blev ikke fundet");
				}

				const rightFoot = overview.patient.feet.find(
					(foot) => foot.side === "right",
				);
				const leftFoot = overview.patient.feet.find(
					(foot) => foot.side === "left",
				);

				if (!rightFoot || !leftFoot) {
					throw new Error("Patientens foddata kunne ikke findes");
				}

				const images = currentNote.overviewImages;

				if (cancelled) return;

				setFootids({
					right: rightFoot.id,
					left: leftFoot.id,
				});

				setPhotos({
					rightTop:
						images.find(
							(image) => image.footId === rightFoot.id && image.view === "top",
						)?.photo ?? null,

					rightSole:
						images.find(
							(image) => image.footId === rightFoot.id && image.view === "sole",
						)?.photo ?? null,

					leftTop:
						images.find(
							(image) => image.footId === leftFoot.id && image.view === "top",
						)?.photo ?? null,

					leftSole:
						images.find(
							(image) => image.footId === leftFoot.id && image.view === "sole",
						)?.photo ?? null,
				});
			} catch (err) {
				if (!cancelled) {
					setError(
						err instanceof Error ? err.message : "Kunne ikke hente billeder",
					);
				}
			} finally {
				if (!cancelled) {
					setLoading(false);
				}
			}
		}
		loadImages();

		return () => {
			cancelled = true;
		};
	}, [patientId, noteId]);

	const photosTaken = Object.values(photos).filter(
		(photo) => photo != null,
	).length;

	const drawingsUsed = 4 - photosTaken;
	const infotext = t("newNote.imageSummary", {
		photos: tn("newNote.photoCount", photosTaken),
		drawings: drawingsUsed,
	});

	/**
	 * Takes a photo with the camera and saves it in the note.
	 *
	 * @param position - Which picture, e.g. `rightTop`.
	 */
	const takePhoto = async (position: keyof typeof photos) => {
		if (!footIds) return;

		setActionError(null);

		const side: Side = position.startsWith("right") ? "right" : "left";
		const view: FootView = position.endsWith("Top") ? "top" : "sole";

		//Requests access to the camera on the device.
		try {
			if (Platform.OS !== "web") {
				const permission = await ImagePicker.requestCameraPermissionsAsync();

				if (!permission.granted) {
					setActionError("Du skal give adgang til kameraet.");
					return;
				}
			}
			// Web browsers do not reliably expose native camera capture, so fall back to the file picker.
			const result =
				Platform.OS === "web"
					? await ImagePicker.launchImageLibraryAsync({
							mediaTypes: ["images"],
							quality: 0.8,
						})
					: await ImagePicker.launchCameraAsync({
							mediaTypes: ["images"],
							allowsEditing: true,
							quality: 0.8,
						});

			//Stops the function if the user cancels.
			if (result.canceled) return;

			//Gets information about the image.
			const asset = result.assets[0];

			const mimeType = asset.mimeType;

			if (mimeType !== "image/jpeg" && mimeType !== "image/png") {
				throw new Error("Billedformatet understøttes ikke.");
			}
			//Adapts the image to the existing type.
			const file: ImageFile = {
				uri: asset.uri,
				name:
					asset.fileName ??
					(mimeType === "image/png" ? "photo.png" : "photo.jpg"),
				type: mimeType,
			};

			//Sends the image to backend.
			const updatedImage = await uploadPrimaryImage(
				noteId,
				footIds[side],
				view,
				file,
			);

			//Updates the image on the screen.
			setPhotos((previous) => ({
				...previous,
				[position]: updatedImage.photo,
			}));
		} catch (err) {
			console.error("Failed to take or upload foot photo:", err);

			setActionError("Kunne ikke tage eller gemme billedet.");
		}
	};

	/**
	 * Goes back to the foot drawing for one picture.
	 *
	 * @param position - Which picture, e.g. `rightTop`.
	 */
	const handleUseDrawing = async (position: keyof typeof photos) => {
		if (!footIds) return;

		const side: Side = position.startsWith("right") ? "right" : "left";

		const view: FootView = position.endsWith("Top") ? "top" : "sole";

		try {
			const updatedImage = await uploadPrimaryImage(
				noteId,
				footIds[side],
				view,
				null,
			);

			setPhotos((previous) => ({
				...previous,
				[position]: updatedImage.photo,
			}));
		} catch (err) {
			console.error("Fejl ved sift til fodgrafik:", err);
			setActionError("Kunne ikke skifte til fodgrafik.");
		}
	};

	if (loading) {
		return (
			<View style={localStyles.center}>
				<ActivityIndicator size="large" />
				<Text style={styles.text}>Henter billeder...</Text>
			</View>
		);
	}

	if (error) {
		return (
			<View style={localStyles.center}>
				<Text style={styles.h3}>Kunne ikke hente billeder</Text>
				<Text style={styles.text}>{error}</Text>
			</View>
		);
	}

	/**
	 * Shows the card for one foot with its top and sole.
	 *
	 * @param side - The foot.
	 * @param title - The card heading.
	 * @returns The card.
	 */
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
						onUseDrawing={() => handleUseDrawing(topPosition)}
					/>

					<FootPhotoCard
						side={side}
						view="sole"
						title="Underside"
						photo={photos[solePosition]}
						onTakePhoto={() => takePhoto(solePosition)}
						onUseDrawing={() => handleUseDrawing(solePosition)}
					/>
				</View>
			</View>
		);
	};

	return (
		<View style={{ flex: 1 }}>
			<ScrollView
				style={styles.screen}
				contentContainerStyle={localStyles.scrollContent}
			>
				<View style={styles.page}>
					{/* The stepper */}
					<JournalStepper currentStep={2} onStepPress={onStepPress} />

					<View style={localStyles.header}>
						<Text style={styles.h1}>Foto eller fodgrafik</Text>
						<Text style={styles.text}>
							Vælg for hver side af foden, om du vil tage et foto eller markere
							på fodgrafikken.
						</Text>
					</View>

					{actionError && (
						<StatusMessage
							variant="error"
							title="Fejl"
							text={actionError}
							onHide={() => setActionError(null)}
						/>
					)}

					<View style={localStyles.feetRow}>
						{renderFoot("right", "Højre fod")}
						{renderFoot("left", "Venstre fod")}
					</View>
				</View>
			</ScrollView>

			{/* Footer */}

			<JournalFooter
				backLabel="Gennemgå"
				infoText={infotext}
				skipLabel={onSkip ? t("newNote.skipToText") : undefined}
				nextLabel="Fortsæt til annotering"
				onBack={() => onBack?.()}
				onSkip={onSkip}
				onNext={() => onNext?.()}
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
	},
});
