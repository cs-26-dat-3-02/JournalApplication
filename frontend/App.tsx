import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import ReviewStepScreen from "./src/screens/newNote/ReviewStepScreen";
import ImagesStepScreen from "./src/screens/newNote/ImagesStepScreen";

export default function App() {
	return <ImagesStepScreen />;
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#fff",
		alignItems: "center",
		justifyContent: "center",
	},
});
