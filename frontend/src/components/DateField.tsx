import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { colors, radius, styles } from "../../styles";
import { t, useLanguage } from "../i18n";
import {
	formatDateInput,
	parseDateInput,
	validateDate,
} from "../utils/validation";
import Icon from "./Icon";
import { Text, TextInput } from "./Text";

const MIN_YEAR = 1900;

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const MONTHS = [
	"jan",
	"feb",
	"mar",
	"apr",
	"may",
	"jun",
	"jul",
	"aug",
	"sep",
	"oct",
	"nov",
	"dec",
] as const;

/**
 * Adds the dashes while the user types a date, so it reads `DD-MM-YYYY`.
 * It does nothing when the user deletes, and leaves `.` and `/` alone.
 *
 * @param next - The text after the change.
 * @param prev - The text before the change.
 * @returns The text to show in the field.
 */
function formatTypedDate(next: string, prev: string): string {
	const trimmed = next.trim();
	const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (isoMatch) {
		return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
	}
	const dmyMatch = trimmed.match(/^(\d{2})[-./](\d{2})[-./](\d{4})$/);
	if (dmyMatch && trimmed !== next) {
		return `${dmyMatch[1]}-${dmyMatch[2]}-${dmyMatch[3]}`;
	}

	// Don't re-insert separators when deleting characters.
	if (next.length < prev.length) return next;

	// If user uses dots or slashes, leave as typed; parseDateInput handles them.
	if (/[./\s]/.test(next)) return next;

	if (!/^[\d-]*$/.test(next)) return next;

	const digits = next.replace(/-/g, "").slice(0, 8);
	if (digits.length <= 2) {
		return next.endsWith("-") && digits.length === 2 ? `${digits}-` : digits;
	}
	if (digits.length <= 4) {
		const formatted = `${digits.slice(0, 2)}-${digits.slice(2)}`;
		return next.endsWith("-") && digits.length === 4
			? `${formatted}-`
			: formatted;
	}
	return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

type PickerView = "days" | "years" | "months";

interface DateFieldProps {
	label: string;
	value: string;
	onChangeText: (value: string) => void;
	placeholder?: string;
	dashed?: boolean;
	wide?: boolean;
	disableFuture?: boolean;
	validateFunc?: ((value: string) => string | null) | null;
}

/**
 * Date input supporting both keyboard entry (`04012001` or `04-01-2001`) and
 * a cross-platform React Native calendar modal with fast year/month selection.
 */
export default function DateField({
	label,
	value,
	onChangeText,
	placeholder,
	dashed,
	wide,
	disableFuture = true,
	validateFunc = validateDate,
}: DateFieldProps) {
	useLanguage();
	const [focused, setFocused] = useState(false);
	const [touched, setTouched] = useState(false);
	const [pickerOpen, setPickerOpen] = useState(false);
	const [pickerView, setPickerView] = useState<PickerView>("days");

	const today = useMemo(() => {
		const now = new Date();
		return {
			year: now.getFullYear(),
			month: now.getMonth() + 1,
			day: now.getDate(),
		};
	}, []);

	const parsed = useMemo(() => parseDateInput(value), [value]);
	const [viewYear, setViewYear] = useState(parsed?.year ?? today.year);
	const [viewMonth, setViewMonth] = useState(parsed?.month ?? today.month);

	const years = useMemo(() => {
		const maxYear = disableFuture ? today.year : today.year + 20;
		const list: number[] = [];
		for (let y = maxYear; y >= MIN_YEAR; y--) list.push(y);
		return list;
	}, [disableFuture, today.year]);

	const digitCount = value.replace(/\D/g, "").length;
	const validationError = validateFunc ? validateFunc(value) : null;
	const showError = validationError !== null && (touched || digitCount >= 8);

	/** Opens the calendar on the typed date's month, or on this month if nothing valid is typed. */
	function openPicker() {
		const target = parseDateInput(value);
		if (target) {
			setViewYear(target.year);
			setViewMonth(target.month);
		} else {
			setViewYear(today.year);
			setViewMonth(today.month);
		}
		setPickerView("days");
		setPickerOpen(true);
	}

	/**
	 * Formats what the user types as a date and passes it on.
	 *
	 * @param next - The new text in the field.
	 */
	function handleTextChange(next: string) {
		const formatted = formatTypedDate(next, value);
		onChangeText(formatted);
	}

	/** Marks the field as touched and cleans up the date's format when the field loses focus. */
	function handleBlur() {
		setFocused(false);
		setTouched(true);
		const target = parseDateInput(value);
		if (target) {
			const normalized = formatDateInput(target.year, target.month, target.day);
			if (normalized !== value) onChangeText(normalized);
		}
	}

	/**
	 * Sets the date picked in the calendar and closes it.
	 *
	 * @param year - The year.
	 * @param month - The month, 1-12.
	 * @param day - The day of the month.
	 */
	function selectDate(year: number, month: number, day: number) {
		onChangeText(formatDateInput(year, month, day));
		setTouched(false);
		setPickerOpen(false);
	}

	/**
	 * Moves the calendar back or forward a number of months.
	 *
	 * @param delta - How many months to move, e.g. `-1` or `1`.
	 */
	function shiftMonth(delta: number) {
		let nextMonth = viewMonth + delta;
		let nextYear = viewYear;
		if (nextMonth < 1) {
			nextMonth = 12;
			nextYear -= 1;
		} else if (nextMonth > 12) {
			nextMonth = 1;
			nextYear += 1;
		}
		if (nextYear < MIN_YEAR) return;
		if (
			disableFuture &&
			(nextYear > today.year ||
				(nextYear === today.year && nextMonth > today.month))
		) {
			return;
		}
		setViewYear(nextYear);
		setViewMonth(nextMonth);
	}

	const canGoNextMonth =
		!disableFuture ||
		viewYear < today.year ||
		(viewYear === today.year && viewMonth < today.month);
	const canGoPrevMonth = viewYear > MIN_YEAR || viewMonth > 1;

	// Build Monday-first calendar cells for the visible month.
	const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
	const firstDayJs = new Date(viewYear, viewMonth - 1, 1).getDay(); // 0 = Sun
	const leadingBlanks = (firstDayJs + 6) % 7; // Monday = 0
	const cells: Array<number | null> = [];
	for (let i = 0; i < leadingBlanks; i++) cells.push(null);
	for (let d = 1; d <= daysInMonth; d++) cells.push(d);
	while (cells.length % 7 !== 0) cells.push(null);

	const rows: Array<Array<number | null>> = [];
	for (let i = 0; i < cells.length; i += 7) {
		rows.push(cells.slice(i, i + 7));
	}

	/**
	 * Checks if a day in the shown month is after today, so it can be disabled.
	 *
	 * @param day - The day of the month.
	 * @returns `true` if future days are disabled and the day is after today.
	 */
	const isFutureDay = (day: number) =>
		disableFuture &&
		(viewYear > today.year ||
			(viewYear === today.year && viewMonth > today.month) ||
			(viewYear === today.year &&
				viewMonth === today.month &&
				day > today.day));

	return (
		<View
			style={[
				styles.field,
				styles.formGridItem,
				wide && styles.formGridItemWide,
			]}
		>
			<Text style={styles.fieldLabel}>{label}</Text>
			<View
				style={[
					styles.input,
					css.inputRow,
					dashed && css.dashedInput,
					focused && styles.inputFocus,
				]}
			>
				<TextInput
					value={value}
					onChangeText={handleTextChange}
					placeholder={placeholder ?? t("datePicker.placeholder")}
					placeholderTextColor={colors.textPlaceholder}
					keyboardType="numbers-and-punctuation"
					maxLength={20}
					onFocus={() => setFocused(true)}
					onBlur={handleBlur}
					style={css.textInput}
				/>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("datePicker.openCalendar")}
					onPress={openPicker}
					style={({ pressed }) => [
						styles.iconBtn,
						pressed && styles.iconBtnPressed,
					]}
				>
					<Icon name="calendar" size={20} color={colors.textMuted} />
				</Pressable>
			</View>

			{showError && (
				<Text style={[styles.text, styles.small, styles.fieldError]}>
					{validationError}
				</Text>
			)}

			<Modal
				transparent
				animationType="fade"
				visible={pickerOpen}
				onRequestClose={() => setPickerOpen(false)}
			>
				<Pressable style={styles.dialog} onPress={() => setPickerOpen(false)}>
					<Pressable
						style={[styles.dialogPanel, css.modalPanel]}
						onPress={(e) => e.stopPropagation()}
					>
						{/* Header */}
						<View style={css.header}>
							{pickerView === "days" ? (
								<Pressable
									accessibilityRole="button"
									accessibilityLabel={t("datePicker.prevMonth")}
									disabled={!canGoPrevMonth}
									onPress={() => shiftMonth(-1)}
									style={({ pressed }) => [
										styles.iconBtn,
										pressed && styles.iconBtnPressed,
										!canGoPrevMonth && styles.btnDisabled,
									]}
								>
									<Icon name="left" size={18} color={colors.textStrong} />
								</Pressable>
							) : (
								<View style={css.navSpacer} />
							)}

							<Pressable
								accessibilityRole="button"
								accessibilityLabel={t("datePicker.chooseYear")}
								onPress={() =>
									setPickerView((prev) => (prev === "days" ? "years" : "days"))
								}
								style={({ pressed }) => [
									styles.btn,
									styles.btnGhost,
									styles.btnSm,
									pressed && styles.btnGhostPressed,
								]}
							>
								<Text style={[styles.h3, css.headerTitle]}>
									{pickerView === "years"
										? t("datePicker.chooseYear")
										: pickerView === "months"
											? `${viewYear} · ${t("datePicker.chooseMonth")}`
											: `${t(`datePicker.month.${MONTHS[viewMonth - 1]}`)} ${viewYear}`}
								</Text>
								<Text style={[styles.xs, styles.muted]}>
									{pickerView === "days" ? "▾" : "▴"}
								</Text>
							</Pressable>

							{pickerView === "days" ? (
								<Pressable
									accessibilityRole="button"
									accessibilityLabel={t("datePicker.nextMonth")}
									disabled={!canGoNextMonth}
									onPress={() => shiftMonth(1)}
									style={({ pressed }) => [
										styles.iconBtn,
										pressed && styles.iconBtnPressed,
										!canGoNextMonth && styles.btnDisabled,
									]}
								>
									<Icon name="right" size={18} color={colors.textStrong} />
								</Pressable>
							) : (
								<View style={css.navSpacer} />
							)}
						</View>

						{/* Day Grid */}
						{pickerView === "days" && (
							<View style={css.grid}>
								<View style={css.weekRow}>
									{WEEKDAYS.map((weekday) => (
										<View key={weekday} style={css.cell}>
											<Text style={[styles.xs, styles.mutedBold]}>
												{t(`datePicker.weekday.${weekday}`)}
											</Text>
										</View>
									))}
								</View>

								{rows.map((row, rowIdx) => (
									// biome-ignore lint/suspicious/noArrayIndexKey: the weeks of a month never reorder.
									<View key={rowIdx} style={css.weekRow}>
										{row.map((day, colIdx) => {
											if (day === null) {
												return (
													<View
														// biome-ignore lint/suspicious/noArrayIndexKey: blank cells have no date and never move.
														key={`empty-${rowIdx}-${colIdx}`}
														style={css.cell}
													/>
												);
											}
											const disabled = isFutureDay(day);
											const isSelected =
												parsed?.year === viewYear &&
												parsed?.month === viewMonth &&
												parsed?.day === day;
											const isToday =
												today.year === viewYear &&
												today.month === viewMonth &&
												today.day === day;

											return (
												<Pressable
													key={day}
													accessibilityRole="button"
													accessibilityState={{
														selected: isSelected,
														disabled,
													}}
													disabled={disabled}
													onPress={() => selectDate(viewYear, viewMonth, day)}
													style={({ pressed }) => [
														css.cell,
														css.dayCell,
														isToday && !isSelected && css.todayCell,
														isSelected && css.selectedCell,
														pressed &&
															!isSelected &&
															!disabled &&
															css.pressedCell,
														disabled && styles.btnDisabled,
													]}
												>
													<Text
														style={[
															styles.text,
															styles.small,
															isSelected && css.selectedText,
															disabled && styles.muted,
														]}
													>
														{day}
													</Text>
												</Pressable>
											);
										})}
									</View>
								))}
							</View>
						)}

						{/* Year Grid */}
						{pickerView === "years" && (
							<ScrollView style={css.yearScroll} showsVerticalScrollIndicator>
								<View style={css.optionGrid}>
									{years.map((yr) => {
										const isSelected = yr === viewYear;
										return (
											<Pressable
												key={yr}
												accessibilityRole="button"
												accessibilityState={{ selected: isSelected }}
												onPress={() => {
													setViewYear(yr);
													if (
														disableFuture &&
														yr === today.year &&
														viewMonth > today.month
													) {
														setViewMonth(today.month);
													}
													setPickerView("months");
												}}
												style={({ pressed }) => [
													css.yearOption,
													isSelected && css.selectedCell,
													pressed && !isSelected && css.pressedCell,
												]}
											>
												<Text
													style={[
														styles.text,
														styles.small,
														isSelected && css.selectedText,
													]}
												>
													{yr}
												</Text>
											</Pressable>
										);
									})}
								</View>
							</ScrollView>
						)}

						{/* Month Grid */}
						{pickerView === "months" && (
							<View style={css.optionGrid}>
								{MONTHS.map((month, idx) => {
									const m = idx + 1;
									const disabled =
										disableFuture && viewYear === today.year && m > today.month;
									const isSelected = m === viewMonth;
									return (
										<Pressable
											key={month}
											accessibilityRole="button"
											accessibilityState={{ selected: isSelected, disabled }}
											disabled={disabled}
											onPress={() => {
												setViewMonth(m);
												setPickerView("days");
											}}
											style={({ pressed }) => [
												css.monthOption,
												isSelected && css.selectedCell,
												pressed && !isSelected && !disabled && css.pressedCell,
												disabled && styles.btnDisabled,
											]}
										>
											<Text
												style={[
													styles.text,
													styles.small,
													isSelected && css.selectedText,
													disabled && styles.muted,
												]}
											>
												{t(`datePicker.shortMonth.${month}`)}
											</Text>
										</Pressable>
									);
								})}
							</View>
						)}

						{/* Footer */}
						<View style={styles.divider} />
						<View style={[styles.row, css.footer]}>
							{value.trim() !== "" ? (
								<Pressable
									accessibilityRole="button"
									onPress={() => {
										onChangeText("");
										setTouched(false);
										setPickerOpen(false);
									}}
									style={({ pressed }) => [
										styles.btn,
										styles.btnGhost,
										styles.btnSm,
										pressed && styles.btnGhostPressed,
									]}
								>
									<Text
										style={[
											styles.btnText,
											styles.btnSmText,
											styles.btnGhostText,
										]}
									>
										{t("datePicker.clear")}
									</Text>
								</Pressable>
							) : (
								<View />
							)}

							<Pressable
								accessibilityRole="button"
								onPress={() => setPickerOpen(false)}
								style={({ pressed }) => [
									styles.btn,
									styles.btnSecondary,
									styles.btnSm,
									pressed && styles.btnSecondaryPressed,
								]}
							>
								<Text
									style={[
										styles.btnText,
										styles.btnSmText,
										styles.btnSecondaryText,
									]}
								>
									{t("datePicker.cancel")}
								</Text>
							</Pressable>
						</View>
					</Pressable>
				</Pressable>
			</Modal>
		</View>
	);
}

const css = StyleSheet.create({
	inputRow: {
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: 0,
		paddingLeft: 16,
		paddingRight: 4,
	},
	dashedInput: {
		borderStyle: "dashed",
		borderColor: colors.borderWarning,
	},
	textInput: {
		flex: 1,
		minHeight: 48,
		fontSize: 16,
		color: colors.textStrong,
		// Remove browser default focus outline on web since the wrapper shows `inputFocus`.
		outlineStyle: "none" as never,
	},
	modalPanel: {
		maxWidth: 380,
		padding: 20,
	},
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 14,
	},
	navSpacer: {
		width: 44,
	},
	headerTitle: {
		textAlign: "center",
	},
	grid: {
		gap: 4,
	},
	weekRow: {
		flexDirection: "row",
		justifyContent: "space-between",
	},
	cell: {
		flex: 1,
		height: 40,
		alignItems: "center",
		justifyContent: "center",
	},
	dayCell: {
		borderRadius: radius.pill,
	},
	todayCell: {
		borderWidth: 1.5,
		borderColor: colors.accent,
	},
	selectedCell: {
		backgroundColor: colors.accent,
	},
	selectedText: {
		color: colors.textInverse,
		fontWeight: "700",
	},
	pressedCell: {
		backgroundColor: colors.accentSoft,
	},
	yearScroll: {
		maxHeight: 264,
	},
	optionGrid: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 6,
		paddingVertical: 4,
	},
	yearOption: {
		width: "23%",
		height: 40,
		borderRadius: radius.sm,
		alignItems: "center",
		justifyContent: "center",
	},
	monthOption: {
		width: "31%",
		height: 46,
		borderRadius: radius.sm,
		alignItems: "center",
		justifyContent: "center",
	},
	footer: {
		justifyContent: "space-between",
	},
});
