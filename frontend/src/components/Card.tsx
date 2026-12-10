import type React from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { styles } from "../../styles";

interface CardProps {
	style?: StyleProp<ViewStyle>;
	children: React.ReactNode;
}

/** Shows a card. Put `CardHead`, `CardBody` and `CardFooter` inside it. */
export function Card({ style, children }: CardProps) {
	return <View style={[styles.card, style]}>{children}</View>;
}

/** Shows the top row of a `Card`. */
export function CardHead({ style, children }: CardProps) {
	return <View style={[styles.cardHead, style]}>{children}</View>;
}

/** Shows the content of a `Card`. */
export function CardBody({ style, children }: CardProps) {
	return <View style={[styles.cardBody, style]}>{children}</View>;
}

/** Shows the bottom row of a `Card`. */
export function CardFooter({ style, children }: CardProps) {
	return <View style={[styles.cardFoot, style]}>{children}</View>;
}
