/**
 * Shared design system for the app, translated from `frontend_demo/assets/style.css`.
 * Use these styles everywhere so all screens look the same. Only add a local
 * `StyleSheet` in a screen for things used by that one screen alone.
 *
 * How to use:
 * - React Native has no style inheritance, so text color and size must be set on
 *   `<Text>`. Most components therefore come as a pair: a box style (`btnPrimary`)
 *   for the `View`/`Pressable` and a text style (`btnPrimaryText`) for the `Text`.
 * - Combine a base style with variants in an array: `[styles.btn, styles.btnPrimary]`.
 * - `...Pressed` styles replace CSS `:hover`. Apply them from `Pressable`:
 *   `style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.btnPrimaryPressed]}`
 * - `...On`, `...Current`, `...Done` and `...Focus` styles are toggled from your own state.
 *
 * @example
 * <Pressable style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.btnPrimaryPressed]}>
 * 	<Text style={[styles.btnText, styles.btnPrimaryText]}>Gem</Text>
 * </Pressable>
 */
import { StyleSheet } from "react-native";

export const palette = {
	orange: "#e96e00",
	orangeDeep: "#c25b00",
	orangeSoft: "#fde7d3",
	black: "#000000",
	ink: "#292924",
	brown: "#54433a",
	star: "#eeb46b",
	starSoft: "#fbedd9",
	pastel: "#f9efe7",
	peach: "#fffaf6",
	grey: "#dfe0df",
	greySoft: "#f2f2f1",
	white: "#ffffff",
	lightGrey: "#cccccc",
	muted: "#6b625c",
	placeholder: "#9a918a",
	line: "rgba(84, 67, 58, 0.16)",
	lineStrong: "rgba(84, 67, 58, 0.3)",
	backdrop: "rgba(41, 41, 36, 0.5)",
} as const;

/**
 * Colors named by purpose. Use for props that take a color instead of a style,
 * e.g. `placeholderTextColor`, icon `color`, `ActivityIndicator` or `StatusBar`.
 */
export const colors = {
	accent: palette.orange,
	accentPressed: palette.orangeDeep,
	accentSoft: palette.orangeSoft,
	focus: palette.orange,

	text: palette.ink,
	textStrong: palette.black,
	textMuted: palette.muted,
	textExtraMuted: palette.lightGrey,
	textAccent: palette.orangeDeep,
	textInverse: palette.white,
	textWarning: palette.brown,
	textPlaceholder: palette.placeholder,

	background: palette.peach,
	surface: palette.white,
	surfaceSoft: palette.pastel,
	surfaceNeutral: palette.greySoft,
	surfacePressed: palette.peach,
	surfaceDark: palette.ink,
	surfaceDarkPressed: palette.black,
	surfaceWarning: palette.starSoft,
	avatar: palette.brown,
	avatarLightText: palette.brown,
	backdrop: palette.backdrop,

	border: palette.line,
	borderStrong: palette.lineStrong,
	borderPressed: palette.brown,
	borderInactive: palette.grey,
	borderWarning: palette.star,

	listHeader: palette.pastel,
	listIndexHover: palette.peach,
} as const;

/** Corner radii. `pill` makes fully rounded buttons, chips and avatars. */
export const radius = {
	/** Menu items and small elements. */
	sm: 10,
	/** Cards, tables, status messages. */
	md: 16,
	/** Dialog panels. */
	lg: 22,
	/** Fully round: buttons, chips, avatars, segmented controls. */
	pill: 999,
} as const;

/** Values for the `boxShadow` style prop. */
export const shadows = {
	/** Resting cards. */
	card: "0 1px 2px rgba(41, 41, 36, 0.05), 0 6px 20px rgba(41, 41, 36, 0.06)",
	/** Things floating above the page: dialogs, menus, status messages. */
	raised: "0 10px 40px rgba(41, 41, 36, 0.18)",
	/** The selected item in a segmented control. */
	selected: "0 1px 3px rgba(41, 41, 36, 0.12)",
	/** Orange glow under primary buttons. */
	primary: "0 2px 8px rgba(233, 110, 0, 0.28)",
	/** Focus ring on inputs. */
	focus: "0 0 0 4px rgba(233, 110, 0, 0.16)",
	/** Ring around the current step in the stepper. */
	current: "0 0 0 3px rgba(233, 110, 0, 0.14)",
} as const;

export const styles = StyleSheet.create({
	// Typography

	/** Default body text. Use on every `<Text>` that has no other text style. */
	text: {
		fontSize: 16,
		lineHeight: 24,
		color: colors.text,
	},
	/** Page title. One per screen, e.g. "Patienter". */
	h1: {
		fontSize: 30,
		lineHeight: 36,
		fontWeight: "700",
		letterSpacing: -0.3,
		color: colors.textStrong,
	},
	/** Section title or dialog title. */
	h2: {
		fontSize: 22,
		lineHeight: 26,
		fontWeight: "700",
		letterSpacing: -0.2,
		color: colors.textStrong,
	},
	/** Card title (inside `cardHead`) and small headings. */
	h3: {
		fontSize: 17,
		lineHeight: 20,
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** Modifier: grey secondary text. Combine: `[styles.text, styles.muted]`. */
	muted: {
		color: colors.textMuted,
	},
	mutedBold: {
		color: colors.textMuted,
		fontWeight: "600",
	},
	/** Modifier: 14px text, e.g. dates and metadata. */
	small: {
		fontSize: 14,
	},
	/** Modifier: 13px text, e.g. footnotes. */
	xs: {
		fontSize: 13,
	},
	/** Small uppercase label above a group of values, e.g. "KONTAKT". */
	label: {
		fontSize: 12,
		fontWeight: "700",
		letterSpacing: 0.72,
		textTransform: "uppercase",
		color: colors.textMuted,
	},

	// Layout

	/** Root `View` of every screen. Gives the peach app background. */
	screen: {
		flex: 1,
		backgroundColor: colors.background,
	},
	/** Centered content column inside `screen`. Bottom padding leaves room for `actionbar`. */
	page: {
		width: "100%",
		maxWidth: 1320,
		alignSelf: "center",
		paddingTop: 28,
		paddingHorizontal: 32,
		paddingBottom: 140,
	},
	/** Top of a page: title on the left, buttons on the right. */
	pageHead: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "flex-end",
		justifyContent: "space-between",
		gap: 24,
		marginBottom: 24,
	},
	/** Subtitle text under the `h1` in `pageHead`. */
	pageSub: {
		marginTop: 6,
		color: colors.textMuted,
	},
	/** Vertical list with 16px between children, e.g. form fields or cards. */
	stack: {
		flexDirection: "column",
		gap: 16,
	},
	/** Horizontal group with 12px between children that wraps, e.g. buttons or chips. */
	row: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 12,
	},
	/** Empty `View` that pushes the following children to the far end of a `row`. */
	spacer: {
		flex: 1,
	},
	/** Thin horizontal line, e.g. between groups in `menu`. */
	divider: {
		height: 1,
		marginVertical: 6,
		marginHorizontal: 4,
		backgroundColor: colors.border,
	},

	// App bar

	/**
	 * White top bar with logo, navigation and profile. It wraps, so the profile menu stays on a
	 * narrow screen or with large text.
	 */
	appbar: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		alignContent: "center",
		columnGap: 24,
		rowGap: 8,
		minHeight: 72,
		paddingVertical: 8,
		paddingHorizontal: 24,
		backgroundColor: colors.surface,
		borderBottomWidth: 1,
		borderBottomColor: colors.border,
	},
	/** Right side of `appbar` (icon buttons, profile). */
	appbarRight: {
		marginLeft: "auto",
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	/** Logo plus clinic name in `appbar`. */
	brand: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
	},
	/** The logo `Image` in `brand`. */
	brandMark: {
		width: 40,
		height: 40,
	},
	/** Clinic name in `brand`. */
	brandTitle: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** Small line under `brandTitle`, e.g. "Journal". */
	brandSub: {
		fontSize: 12,
		color: colors.textMuted,
	},
	/** Round 48px button holding only an icon, e.g. settings or close. */
	iconBtn: {
		alignItems: "center",
		justifyContent: "center",
		width: 48,
		height: 48,
		borderRadius: radius.pill,
	},
	/** `iconBtn` while pressed. */
	iconBtnPressed: {
		backgroundColor: colors.surfaceNeutral,
	},
	/** `iconBtn` for the screen you are on. Use `colors.textAccent` for the icon. */
	iconBtnCurrent: {
		backgroundColor: colors.surfaceSoft,
	},
	/** Dropdown panel under a button, e.g. the profile menu. Parent needs `position: "relative"`. */
	menu: {
		position: "absolute",
		right: 0,
		top: "100%",
		marginTop: 8,
		width: 260,
		padding: 8,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: radius.md,
		boxShadow: shadows.raised,
	},
	/** One pressable line in `menu`. */
	menuItem: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		padding: 12,
		borderRadius: radius.sm,
	},
	/** `menuItem` while pressed. */
	menuItemPressed: {
		backgroundColor: colors.surfacePressed,
	},
	/** Text in `menuItem`. */
	menuItemText: {
		fontSize: 15,
		fontWeight: "600",
		color: colors.text,
	},
	/** Add to `menuItemText` for the chosen item, e.g. in a `Dropdown`. */
	menuItemTextOn: {
		color: colors.textAccent,
	},
	/** Top of the profile `menu`: avatar, name, role and clinic. */
	menuHead: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingTop: 10,
		paddingHorizontal: 12,
		paddingBottom: 8,
	},
	/** Name in `menuHead`. */
	menuHeadName: {
		fontSize: 16,
		fontWeight: "700",
		color: palette.black,
	},
	/** Role and clinic in `menuHead`. */
	menuHeadSub: {
		fontSize: 12,
		color: palette.muted,
	},
	/** Profile button in `appbarRight`: avatar plus name and role. Add `iconBtnPressed` on hover/press. */
	profileBtn: {
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
		paddingVertical: 4,
		paddingLeft: 4,
		paddingRight: 12,
		borderRadius: radius.pill,
	},
	/**Name Text in header */
	menuProfileName: {
		fontSize: 14,
		fontWeight: "600",
		color: palette.ink,
	},
	/**Role Text in header */
	menuProfileRole: {
		fontSize: 12,
		color: palette.muted,
	},

	// Segmented control

	/**
	 * Grey pill holding a few options where one is selected.
	 * Use for main navigation, tabs (S/O/P) and view toggles (top/sole).
	 */
	seg: {
		flexDirection: "row",
		alignSelf: "flex-start",
		gap: 4,
		padding: 4,
		borderRadius: radius.pill,
		backgroundColor: colors.surfaceNeutral,
	},
	/** One option in `seg`. */
	segItem: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 40,
		paddingHorizontal: 18,
		borderRadius: radius.pill,
	},
	/** Add to `segItem` for the selected option. */
	segItemOn: {
		backgroundColor: colors.surface,
		boxShadow: shadows.selected,
	},
	/** `segItem` while hovered or pressed. */
	segItemPressed: {
		backgroundColor: "rgba(255, 255, 255, 0.7)",
	},
	/** Text in `segItem`. */
	segText: {
		fontSize: 15,
		fontWeight: "600",
		color: colors.text,
	},
	/** Add to `segText` for the selected option. */
	segTextOn: {
		color: colors.textStrong,
	},

	// Avatar

	/** Round circle with a person's initials. Put `avatarText` inside. */
	avatar: {
		alignItems: "center",
		justifyContent: "center",
		width: 40,
		height: 40,
		borderRadius: radius.pill,
		backgroundColor: colors.avatar,
	},
	/** Light avatar variant, e.g. for patients. Pair with `avatarTextLight`. */
	avatarLight: {
		backgroundColor: colors.surfaceSoft,
	},
	/** 56px avatar, used in `patientbar`. Pair with `avatarTextLarge`. */
	avatarLarge: {
		width: 56,
		height: 56,
	},
	/** Initials in `avatar`. */
	avatarText: {
		fontSize: 14,
		fontWeight: "700",
		color: colors.textInverse,
	},
	/** Initials in `avatarLight`. */
	avatarTextLight: {
		color: colors.avatarLightText,
	},
	/** Initials in `avatarLarge`. */
	avatarTextLarge: {
		fontSize: 18,
	},

	// Patient bar

	/** Header on patient screens: avatar, name, metadata and CAVE. */
	patientbar: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 16,
		marginBottom: 24,
	},
	/** The patient's name in `patientbar`. */
	patientName: {
		fontSize: 28,
		lineHeight: 34,
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** Row of facts under `patientName`, e.g. age and phone. */
	patientMeta: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 14,
		marginTop: 4,
	},
	/** Each fact in `patientMeta`. */
	patientMetaText: {
		fontSize: 15,
		color: colors.textMuted,
	},
	/** Yellow warning badge for allergies and important health info (CAVE). */
	cave: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 36,
		paddingHorizontal: 14,
		borderRadius: radius.pill,
		borderWidth: 1,
		borderColor: colors.borderWarning,
		backgroundColor: colors.surfaceWarning,
	},
	/** Text in `cave`. */
	caveText: {
		fontSize: 14,
		fontWeight: "700",
		color: colors.textWarning,
	},

	// Cards

	/** White box that groups content. Add `cardPad`, or `cardHead` + `cardBody`, inside. */
	card: {
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: radius.md,
		boxShadow: shadows.card,
	},
	/** Add to `card` for a flat, soft card, e.g. a summary or side info. */
	cardPastel: {
		backgroundColor: colors.surfaceSoft,
		borderColor: "transparent",
		boxShadow: "none",
	},
	/** Add to `card` when it has no header, just padded content. */
	cardPad: {
		padding: 24,
	},
	/** Top row of a card: `h3` on the left, a link or button on the right. */
	cardHead: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
		paddingVertical: 16,
		paddingHorizontal: 24,
		borderBottomWidth: 1,
		borderBottomColor: colors.border,
	},
	/** Content under `cardHead`. */
	cardBody: {
		paddingTop: 20,
		paddingHorizontal: 24,
		paddingBottom: 24,
	},
	/** Footer row of a card, below `cardBody`. */
	cardFoot: {},
	/** Heading row above a group of cards: `h2` on the left, action on the right. */
	sectionTitle: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 16,
		marginTop: 8,
		marginBottom: 14,
	},

	// Buttons

	/**
	 * Base for every button. Always combine with one color variant
	 * (`btnPrimary`, `btnSecondary`, `btnGhost`, `btnDark`) and optionally one size.
	 * The `Text` inside takes `btnText` plus the matching `...Text` style.
	 */
	btn: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 10,
		minHeight: 48,
		paddingHorizontal: 22,
		borderWidth: 1.5,
		borderColor: "transparent",
		borderRadius: radius.pill,
	},
	/** Base text for every button. */
	btnText: {
		fontSize: 16,
		fontWeight: "700",
	},
	/** Orange button for the main action on a screen, e.g. "Gem" or "Godkend". Use one per screen. */
	btnPrimary: {
		backgroundColor: colors.accent,
		boxShadow: shadows.primary,
	},
	/** `btnPrimary` while pressed. */
	btnPrimaryPressed: {
		backgroundColor: colors.accentPressed,
	},
	/** Text in `btnPrimary`. */
	btnPrimaryText: {
		color: colors.textInverse,
	},
	/** White outlined button for secondary actions, e.g. "Annuller" or "Rediger". */
	btnSecondary: {
		backgroundColor: colors.surface,
		borderColor: colors.borderStrong,
	},
	/** `btnSecondary` while pressed. */
	btnSecondaryPressed: {
		backgroundColor: colors.surfacePressed,
		borderColor: colors.borderPressed,
	},
	/** Text in `btnSecondary`. */
	btnSecondaryText: {
		color: colors.textStrong,
	},
	/** Borderless button for low-priority actions, e.g. "Tilbage". */
	btnGhost: {
		backgroundColor: "transparent",
	},
	/** `btnGhost` while pressed. */
	btnGhostPressed: {
		backgroundColor: colors.surfaceNeutral,
	},
	/** Text in `btnGhost`. */
	btnGhostText: {
		color: colors.text,
	},
	/** Dark button for strong actions that are not the main flow, e.g. on the consent screen. */
	btnDark: {
		backgroundColor: colors.surfaceDark,
	},
	/** `btnDark` while pressed. */
	btnDarkPressed: {
		backgroundColor: colors.surfaceDarkPressed,
	},
	/** Text in `btnDark`. */
	btnDarkText: {
		color: colors.textInverse,
	},
	/** Small button, e.g. inside a card head or table row. Pair with `btnSmText`. */
	btnSm: {
		minHeight: 40,
		paddingHorizontal: 16,
	},
	/** Text in `btnSm`. */
	btnSmText: {
		fontSize: 14,
	},
	/** Large button, e.g. login. Pair with `btnLgText`. */
	btnLg: {
		minHeight: 56,
		paddingHorizontal: 28,
	},
	/** Text in `btnLg`. */
	btnLgText: {
		fontSize: 17,
	},
	/** Extra large touch target, e.g. on the patient's consent screen. Pair with `btnXlText`. */
	btnXl: {
		minHeight: 72,
		paddingHorizontal: 36,
	},
	/** Text in `btnXl`. */
	btnXlText: {
		fontSize: 21,
	},
	/** Makes the button fill the full width of its parent. */
	btnBlock: {
		alignSelf: "stretch",
	},
	/** Add when the button is `disabled`. */
	btnDisabled: {
		opacity: 0.5,
	},
	/** Orange bold text that acts as a link, e.g. "Se alle". Put on a `Text` inside a `Pressable`. */
	linkBtn: {
		fontWeight: "700",
		color: colors.textAccent,
	},

	// Chips

	/**
	 * Small pill showing a status or tag. Combine with a variant below
	 * and put `chipText` plus the matching `...Text` style on the `Text`.
	 */
	chip: {
		flexDirection: "row",
		alignItems: "center",
		alignSelf: "flex-start",
		gap: 6,
		height: 28,
		paddingHorizontal: 12,
		borderRadius: radius.pill,
		backgroundColor: colors.surfaceNeutral,
	},
	/** Base text in `chip`. */
	chipText: {
		fontSize: 13,
		fontWeight: "700",
		color: colors.text,
	},
	/** Small dot before the chip text. Set `backgroundColor` to the text color. */
	chipDot: {
		width: 8,
		height: 8,
		borderRadius: radius.pill,
	},
	/** Status: active, e.g. an active finding or patient. */
	chipActive: {
		backgroundColor: colors.accentSoft,
	},
	/** Text in `chipActive`. */
	chipActiveText: {
		color: colors.textAccent,
	},
	/** Status: done or resolved. */
	chipDone: {
		backgroundColor: colors.surfaceNeutral,
	},
	/** Text in `chipDone`. */
	chipDoneText: {
		color: colors.textMuted,
	},
	/** Status: draft, e.g. a journal note not yet approved. Also pending consent. */
	chipDraft: {
		backgroundColor: colors.surfaceWarning,
	},
	/** Text in `chipDraft`. */
	chipDraftText: {
		color: colors.textWarning,
	},
	/** Status: approved journal note. */
	chipApproved: {
		backgroundColor: colors.surfaceDark,
	},
	/** Text in `chipApproved`. */
	chipApprovedText: {
		color: colors.textInverse,
	},
	/** Status: new, e.g. a finding registered in this note. */
	chipNew: {
		backgroundColor: colors.accent,
	},
	/** Text in `chipNew`. */
	chipNewText: {
		color: colors.textInverse,
	},
	/** Neutral outlined chip for tags and filters. */
	chipOutline: {
		backgroundColor: "transparent",
		borderWidth: 1.5,
		borderColor: colors.borderStrong,
	},

	// Forms

	/** Wrapper for one form field: `fieldLabel`, the input, then an optional `fieldHint`. */
	field: {
		gap: 8,
	},
	/** Label above an input. */
	fieldLabel: {
		fontSize: 14,
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** The "*" after a required field's label. Nest a `Text` inside `fieldLabel`. */
	fieldRequired: {
		color: colors.textWarning,
	},
	/** Help text under an input. */
	fieldHint: {
		fontSize: 13,
		color: colors.textMuted,
	},
	/** Every `TextInput`. Also set `placeholderTextColor={colors.textPlaceholder}`. */
	input: {
		width: "100%",
		minHeight: 52,
		paddingHorizontal: 16,
		borderWidth: 1.5,
		borderColor: colors.borderStrong,
		borderRadius: 12,
		backgroundColor: colors.surface,
		fontSize: 16,
		color: colors.textStrong,
	},
	/** Add to `input` while it has focus (track with `onFocus`/`onBlur`). */
	inputFocus: {
		borderColor: colors.focus,
		boxShadow: shadows.focus,
	},
	/** Add to `input` when an icon sits on its left, e.g. search. */
	inputWithIcon: {
		paddingLeft: 48,
	},
	/** `View` holding the icon over `inputWithIcon`. Wrap both in a `View`. */
	inputIcon: {
		position: "absolute",
		left: 16,
		top: 0,
		bottom: 0,
		justifyContent: "center",
	},
	/** Add to `input` for multiline text, e.g. journal text. Use with `multiline`. */
	textarea: {
		minHeight: 120,
		paddingVertical: 14,
		lineHeight: 25,
		textAlignVertical: "top",
	},
	/** Round dictation button in the top right corner of a `textarea`. */
	mic: {
		position: "absolute",
		right: 10,
		top: 10,
		alignItems: "center",
		justifyContent: "center",
		width: 44,
		height: 44,
		borderRadius: radius.pill,
		backgroundColor: colors.surfaceSoft,
	},
	/** `mic` while pressed or recording. */
	micPressed: {
		backgroundColor: colors.accentSoft,
	},
	/** Add to `input` for the field of a `Dropdown`: text, then a chevron. */
	dropdown: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
	},
	/** The chosen option in `dropdown`. */
	dropdownText: {
		flexShrink: 1,
		fontSize: 16,
		color: colors.textStrong,
	},
	/** Add to `dropdownText` when nothing is chosen. */
	dropdownPlaceholder: {
		color: colors.textPlaceholder,
	},
	/** Chevron in `dropdown`, pointing down. */
	dropdownChev: {
		transform: [{ rotate: "90deg" }],
	},
	/** Chevron in `dropdown` while the menu is open, pointing up. */
	dropdownChevOpen: {
		transform: [{ rotate: "-90deg" }],
	},
	/** Invisible layer behind the menu of a `Dropdown`; pressing it closes the menu. */
	dropdownBackdrop: {
		position: "absolute",
		top: 0,
		right: 0,
		bottom: 0,
		left: 0,
	},
	/** Add to `menu` for the menu of a `Dropdown`, placed under its field. */
	dropdownMenu: {
		top: "auto",
		right: "auto",
		marginTop: 0,
		maxHeight: 300,
		padding: 6,
	},
	/** Add to `menuItem` in a `Dropdown`: label left, check mark right. */
	dropdownItem: {
		justifyContent: "space-between",
		paddingVertical: 10,
	},
	/** Two-column form layout. Wrap each `field` in `formGridItem`. */
	formGrid: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 20,
	},
	/** One cell in `formGrid`, half the width. */
	formGridItem: {
		flexBasis: "45%",
		flexGrow: 1,
	},
	/** Add to `formGridItem` for a field spanning both columns, e.g. address. */
	formGridItemWide: {
		flexBasis: "100%",
	},
	/** Pressable row with a checkbox and its label. */
	check: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		minHeight: 48,
	},
	/** The square in `check`. Put a check icon inside when on. */
	checkBox: {
		alignItems: "center",
		justifyContent: "center",
		width: 24,
		height: 24,
		borderWidth: 1.5,
		borderColor: colors.borderStrong,
		borderRadius: 6,
		backgroundColor: colors.surface,
	},
	/** Add to `checkBox` when checked. */
	checkBoxOn: {
		borderColor: colors.accent,
		backgroundColor: colors.accent,
	},
	/** Label text in `check`. */
	checkText: {
		fontWeight: "600",
		color: colors.text,
	},

	// Description list

	/** Read-only list of label/value pairs, e.g. patient info. Contains `dlRow`s. */
	dl: {
		gap: 14,
	},
	/** One pair in `dl`: a `dt` and a `dd` side by side. */
	dlRow: {
		flexDirection: "row",
		gap: 16,
	},
	/** The label in `dlRow`, e.g. "Telefon". */
	dt: {
		width: 150,
		fontSize: 14,
		fontWeight: "700",
		color: colors.textMuted,
	},
	/** The value in `dlRow`. */
	dd: {
		flex: 1,
		color: colors.textStrong,
	},

	// Table

	/** Wrapper for a list shown as a table, e.g. patients or employees. Put inside a `card`. */
	table: {
		overflow: "hidden",
		borderRadius: radius.md,
	},
	/** Header row of `table`. Contains `th` texts. */
	tableHead: {
		flexDirection: "row",
		backgroundColor: colors.surfaceSoft,
	},
	/** One data row. Use a `Pressable` if the row opens something. Contains `td` views. */
	tableRow: {
		flexDirection: "row",
		alignItems: "center",
		borderTopWidth: 1,
		borderTopColor: colors.border,
	},
	/** `tableRow` while pressed. */
	tableRowPressed: {
		backgroundColor: colors.surfacePressed,
	},
	/** Column heading text. Give `th` and `td` in the same column the same `flex`. */
	th: {
		flex: 1,
		paddingVertical: 14,
		paddingHorizontal: 20,
		fontSize: 12,
		fontWeight: "700",
		letterSpacing: 0.72,
		textTransform: "uppercase",
		color: colors.textMuted,
	},
	/** One cell in `tableRow`. */
	td: {
		flex: 1,
		paddingVertical: 16,
		paddingHorizontal: 20,
	},
	/** Bold text in the first cell that names the row, e.g. the patient's name. */
	rowLink: {
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** Avatar plus name side by side, e.g. in a table cell. */
	person: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
	},

	// Stepper

	/** Top of the new-note flow: title on the left, `draftState` on the right. */
	flowhead: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 20,
		marginBottom: 20,
	},
	/** "Kladde gemt" indicator in `flowhead`. */
	draftState: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	/** Text in `draftState`. */
	draftStateText: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.textMuted,
	},
	/** Row of steps in a multi-step flow, e.g. the five steps of a new note. Contains `step`s. */
	stepper: {
		flexDirection: "row",
		gap: 8,
		marginBottom: 28,
	},
	/** One step: `stepNum` circle, then `stepTitle` and `stepSub`. */
	step: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingVertical: 12,
		paddingHorizontal: 14,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		backgroundColor: colors.surface,
	},
	/** Add to `step` for the step the user is on. */
	stepCurrent: {
		borderColor: colors.accent,
		boxShadow: shadows.current,
	},
	/** Circle with the step number. Pair with `stepNumText`. */
	stepNum: {
		alignItems: "center",
		justifyContent: "center",
		width: 32,
		height: 32,
		borderWidth: 2,
		borderColor: colors.borderInactive,
		borderRadius: radius.pill,
	},
	/** Add to `stepNum` for completed steps. */
	stepNumDone: {
		borderColor: colors.accent,
		backgroundColor: colors.accent,
	},
	/** Add to `stepNum` for the current step. */
	stepNumCurrent: {
		borderColor: colors.accent,
	},
	/** Number in `stepNum`. */
	stepNumText: {
		fontSize: 14,
		fontWeight: "700",
		color: colors.textMuted,
	},
	/** Add to `stepNumText` for completed steps. */
	stepNumTextDone: {
		color: colors.textInverse,
	},
	/** Add to `stepNumText` for the current step. */
	stepNumTextCurrent: {
		color: colors.textAccent,
	},
	/** Step name, e.g. "Billeder". */
	stepTitle: {
		fontSize: 15,
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** Add to `stepTitle` for steps not reached yet. */
	stepTitleTodo: {
		color: colors.textMuted,
	},
	/** Short description under `stepTitle`. */
	stepSub: {
		fontSize: 12,
		color: colors.textMuted,
	},

	// Action bar

	/**
	 * Bar pinned to the bottom of the screen with the screen's main buttons,
	 * e.g. "Tilbage" and "Næste" in the new-note flow. Place it last in `screen`.
	 */
	actionbar: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: "rgba(255, 255, 255, 0.96)",
		borderTopWidth: 1,
		borderTopColor: colors.border,
	},
	/** Content of `actionbar`, aligned with `page`. Use `spacer` to push buttons right. */
	actionbarInner: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		width: "100%",
		maxWidth: 1320,
		alignSelf: "center",
		paddingVertical: 14,
		paddingHorizontal: 32,
	},
	/** Short help text in `actionbar`, e.g. "2 fund mangler beskrivelse". */
	actionbarHint: {
		fontSize: 14,
		color: colors.textMuted,
	},

	// Journal entries

	/** One entry in a journal history: `entryWhen` on the left, `entryText` on the right. */
	entry: {
		flexDirection: "row",
		gap: 24,
		paddingVertical: 20,
		borderTopWidth: 1,
		borderTopColor: colors.border,
	},
	/** Add to the first `entry` to remove its top border. */
	entryFirst: {
		borderTopWidth: 0,
	},
	/** Date and author column of `entry`. */
	entryWhen: {
		width: 150,
	},
	/** The journal text of `entry`. Larger for easy reading. */
	entryText: {
		flex: 1,
		fontSize: 17,
		lineHeight: 27,
		color: colors.textStrong,
	},

	// Dialog

	/**
	 * Full-screen dimmed overlay. Use as the root `View` inside
	 * `<Modal transparent animationType="fade">`, with `dialogPanel` inside.
	 * Use for confirmations, e.g. "Slet patient?".
	 */
	dialog: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		padding: 24,
		backgroundColor: colors.backdrop,
	},
	/** White box in `dialog`: optional `iconHero`, `h2` with `dialogTitle`, text, `dialogActions`. */
	dialogPanel: {
		width: "100%",
		maxWidth: 560,
		maxHeight: "100%",
		padding: 28,
		borderRadius: radius.lg,
		backgroundColor: colors.surface,
		boxShadow: shadows.raised,
	},
	/** Add to `dialogPanel` for dialogs with more content, e.g. a form. */
	dialogPanelWide: {
		maxWidth: 760,
	},
	/** Add to the `h2` in `dialogPanel`. */
	dialogTitle: {
		marginBottom: 10,
	},
	/** Button row at the bottom of `dialogPanel`, aligned right. Primary button last. */
	dialogActions: {
		flexDirection: "row",
		flexWrap: "wrap",
		justifyContent: "flex-end",
		gap: 12,
		marginTop: 24,
	},
	/** Position for an `iconBtn` close button in the corner of `dialogPanel`. */
	dialogClose: {
		position: "absolute",
		right: 16,
		top: 16,
	},
	/** Large round icon at the top of a dialog. Use `colors.textAccent` for the icon. */
	iconHero: {
		alignItems: "center",
		justifyContent: "center",
		width: 56,
		height: 56,
		marginBottom: 16,
		borderRadius: radius.pill,
		backgroundColor: colors.surfaceSoft,
	},

	// Status message

	/** Short dark message at the top confirming an action, e.g. "Notat godkendt". Hide it after a few seconds. */
	statusMessage: {
		position: "absolute",
		top: 88,
		alignSelf: "center",
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		maxWidth: 640,
		paddingVertical: 14,
		paddingLeft: 18,
		paddingRight: 16,
		borderRadius: radius.md,
		backgroundColor: colors.surfaceDark,
		boxShadow: shadows.raised,
	},
	/** Orange circle with a check icon on the left of `statusMessage`. */
	statusMessageIcon: {
		alignItems: "center",
		justifyContent: "center",
		width: 32,
		height: 32,
		borderRadius: radius.pill,
		backgroundColor: colors.accent,
	},
	/** Main line of `statusMessage`. */
	statusMessageTitle: {
		fontWeight: "700",
		color: colors.textInverse,
	},
	/** Secondary line of `statusMessage`. */
	statusMessageText: {
		fontSize: 14,
		color: colors.textInverse,
		opacity: 0.85,
	},
	/** Wrapper that floats a `StatusMessage` banner near the top of a screen. */
	statusOverlay: {
		position: "absolute",
		top: 16,
		left: 16,
		right: 16,
		zIndex: 50,
		alignItems: "center",
	},

	// Split layout & centered forms

	/** Left column in a split-screen layout with a soft surface and right border. */
	splitLeft: {
		flex: 1,
		backgroundColor: colors.surfaceSoft,
		padding: 32,
		justifyContent: "space-between",
		borderRightWidth: 1,
		borderRightColor: colors.border,
	},
	/** Wider right column in a split-screen layout. */
	splitRight: {
		flex: 1.3,
	},
	/** Scrollable container that centers form content vertically and horizontally. */
	centeredFormScroll: {
		padding: 40,
		justifyContent: "center",
		alignItems: "center",
		flexGrow: 1,
	},
	/** Constrains a form or card group to a comfortable max width. */
	formBox: {
		width: "100%",
		maxWidth: 380,
	},

	// Icons & badges

	/** Small circular badge for an icon or logo mark. */
	iconCircle: {
		width: 36,
		height: 36,
		borderRadius: radius.pill,
		backgroundColor: colors.accentSoft,
		justifyContent: "center",
		alignItems: "center",
		overflow: "hidden",
	},
	/** Image fill inside `iconCircle` or `iconBox` when a logo asset is rendered. */
	iconImage: {
		width: "100%",
		height: "100%",
	},
	/** Text inside `iconCircle`, e.g. an italicized "i". */
	iconCircleText: {
		color: colors.textAccent,
		fontStyle: "italic",
		fontWeight: "700",
	},
	/** Rounded square icon container with right spacing before text. */
	iconBox: {
		width: 40,
		height: 40,
		backgroundColor: colors.surfaceSoft,
		borderRadius: radius.sm,
		justifyContent: "center",
		alignItems: "center",
		marginRight: 14,
	},
	/** Emoji or icon glyph inside `iconBox`. */
	iconBoxEmoji: {
		fontSize: 20,
	},

	// Language switcher

	/** Pill button for selecting a language. */
	langBtn: {
		paddingVertical: 6,
		paddingHorizontal: 12,
		borderRadius: radius.sm,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.borderStrong,
	},
	/** Add to `langBtn` for the currently active language. */
	langBtnActive: {
		backgroundColor: colors.accentSoft,
		borderColor: colors.accent,
	},
	/** Label text inside `langBtn`. */
	langText: {
		color: colors.textMuted,
		fontSize: 12,
		fontWeight: "700",
	},
	/** Add to `langText` when `langBtn` is active. */
	langTextActive: {
		color: colors.textAccent,
	},

	// Form validation

	/** Inline validation error message below a form field. */
	fieldError: {
		color: colors.textAccent,
		marginTop: 6,
	},

	// Notice and empty state

	/** Inline info box inside a page, e.g. "Patienten har ikke givet samtykke endnu". Icon, then `noticeText`. */
	notice: {
		flexDirection: "row",
		gap: 14,
		paddingVertical: 16,
		paddingHorizontal: 18,
		borderRadius: 14,
		backgroundColor: colors.surfaceSoft,
	},
	/** Add to `notice` for warnings, e.g. upcoming deletion. */
	noticeWarn: {
		borderWidth: 1,
		borderColor: colors.borderWarning,
		backgroundColor: colors.surfaceWarning,
	},
	/** Text in `notice`. */
	noticeText: {
		flex: 1,
		fontSize: 15,
		color: colors.textWarning,
	},
	/** Bold lead-in nested in `noticeText`, e.g. "Bemærk:". */
	noticeStrong: {
		fontWeight: "700",
		color: colors.textStrong,
	},
	/** Dashed box shown when a list has no items, e.g. "Ingen patienter endnu". */
	empty: {
		alignItems: "center",
		gap: 12,
		paddingVertical: 48,
		paddingHorizontal: 24,
		borderWidth: 1.5,
		borderStyle: "dashed",
		borderColor: colors.borderStrong,
		borderRadius: radius.md,
		backgroundColor: colors.surface,
	},
	/** Text in `empty`. */
	emptyText: {
		textAlign: "center",
		color: colors.textMuted,
	},

	// Language switcher

	/** Compact row of language tabs (DA / EN / DE), e.g. on login and consent screens. */
	lang: {
		flexDirection: "row",
		alignItems: "center",
		gap: 4,
	},
	/** One language option in `lang`. */
	langItem: {
		alignItems: "center",
		justifyContent: "center",
		minWidth: 44,
		height: 36,
		paddingHorizontal: 10,
		borderRadius: radius.pill,
	},
	/** Add to `langItem` for the active language on light backgrounds. */
	langItemOn: {
		backgroundColor: colors.surfaceNeutral,
	},
	/** Text in `langItem`. */
	langItemText: {
		fontSize: 13,
		fontWeight: "700",
		color: colors.text,
		opacity: 0.75,
	},
	/** Add to `langItemText` for the active language. */
	langItemTextOn: {
		color: colors.textStrong,
		opacity: 1,
	},
	// Helpers

	/** Horizontal group with an icon and a label, 6px apart (`.hlabel`). */
	hlabel: {
		flexDirection: "row",
		alignItems: "center",
		alignSelf: "flex-start",
		gap: 6,
	},

	// Health view

	/** Vertical list of read-only items (`.hview`). Each item is a `hviewItem`. */
	hview: {
		flexDirection: "column",
		gap: 10,
	},
	/** One item in `hview` (`.hview li`). */
	hviewItem: {},
	/** Row with the name and an optional chip in `hviewItem`. */
	hviewTitleRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 8,
	},
	/** Bold name in `hviewItem` (`.hview li b`). */
	hviewStrong: {
		fontWeight: "600",
		color: colors.textStrong,
	},
	/** Small chip inside `hviewItem` (`.hview li .chip`). */
	hviewChip: {
		height: 22,
		paddingHorizontal: 8,
	},
	/** Text in `hviewChip`. */
	hviewChipText: {
		fontSize: 11,
	},
	/** Secondary line under the main line in `hviewItem`. */
	hviewSub: {
		fontSize: 14,
		color: colors.textMuted,
	},

	/** Vertical list of editable rows (`.hlist`). Contains `hrow`s. */
	hlist: {
		flexDirection: "column",
		gap: 8,
	},
	/** One editable row in `hlist`: two inputs, a toggle and a small button (`.hrow`). */
	hrow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	/** First column in `hrow` (`minmax(0, 1fr)`). */
	hrowCol1: {
		flex: 1,
		minWidth: 0,
	},
	/** Second column in `hrow` (`minmax(0, 1.4fr)`). */
	hrowCol2: {
		flex: 1.4,
		minWidth: 0,
	},
	/** Third column in `hrow` (`auto`). Sizes to its content. */
	hrowCol3: {
		flexGrow: 0,
		flexShrink: 0,
	},
	/** Fourth column in `hrow` (`44px`). */
	hrowCol4: {
		width: 44,
	},
	/** Add to `input` in the "add new" row (`.hrow.add .input`). */
	hrowAddInput: {
		borderStyle: "dashed",
	},
	/** Add to `flagtoggle` in the "add new" row (`.hrow.add .flagtoggle`). */
	hrowAddToggle: {
		opacity: 0.5,
	},
	patientsListHeader: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
		paddingVertical: 16,
		paddingHorizontal: 24,
		borderWidth: 0,
		backgroundColor: colors.listHeader,
		borderTopLeftRadius: radius.md,
		borderTopRightRadius: radius.md,
	},
	patientsListIndex: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
		paddingVertical: 16,
		paddingHorizontal: 24,
		backgroundColor: colors.surface,
		borderColor: colors.listHeader,
	},
	patientsListEmpty: {
		alignItems: "center",
		gap: 12,
		paddingVertical: 48,
		paddingHorizontal: 24,
		borderWidth: 1.5,
		borderStyle: "dashed",
		borderColor: colors.borderStrong,
		borderRadius: radius.md,
		backgroundColor: colors.surface,
		borderTopLeftRadius: 0,
		borderTopRightRadius: 0,
	},
});
