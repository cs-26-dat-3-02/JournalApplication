import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { colors, styles } from "../../../styles";
import { logOut } from "../../api/accessControl";
import { getClinics } from "../../api/systemAdministration";
import { useAuth } from "../../auth/AuthContext";
import AppHeader from "../../components/AppHeader";
import Chip, { type ChipTone } from "../../components/Chip";
import Icon from "../../components/Icon";
import SearchBar from "../../components/SearchBar";
import StatusMessage from "../../components/StatusMessage";
import { Text } from "../../components/Text";
import { t } from "../../i18n";
import type { ClinicListItem, ClinicState } from "../../types/organisation";
import CreateClinicDialog from "./CreateClinicDialog";
import EditClinicDialog from "./EditClinicDialog";

/** The chip color for clinic states. */
const stateTones: Record<ClinicState, ChipTone> = {
	setup: "draft",
	active: "active",
	deactivated: "done",
};

/** The system admin screen with the list of clinics. */
export default function SystemAdministrationScreen() {
	const { me, setMe } = useAuth();
	const [search, setSearch] = useState("");
	const [clinics, setClinics] = useState<ClinicListItem[]>([]);
	const [loadError, setLoadError] = useState(false);
	const [reload, setReload] = useState(0);
	const [creating, setCreating] = useState(false);
	const [editing, setEditing] = useState<ClinicListItem | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	/** Hides the status message. */
	const hideMessage = useCallback(() => setMessage(null), []);

	// biome-ignore lint/correctness/useExhaustiveDependencies: reload is a counter that is bumped to fetch the list again.
	useEffect(() => {
		let cancelled = false;
		getClinics(search)
			.then((rows) => {
				if (cancelled) return;
				setClinics(rows);
				setLoadError(false);
			})
			.catch(() => {
				if (!cancelled) setLoadError(true);
			});
		return () => {
			cancelled = true;
		};
	}, [search, reload]);

	const displayFirstName = me?.firstName || me?.email.split("@")[0] || "System";
	const displayLastName = me?.lastName || "";

	return (
		<View style={styles.screen}>
			<AppHeader
				clinicName={t("system.organisation")}
				firstName={displayFirstName}
				lastName={displayLastName}
				userRole="systemAdmin"
				settingsActive
				onSettingsPress={() => {}}
				onMenuSelect={(item) => {
					if (item === "logOut") {
						void logOut().finally(() => setMe(null));
					}
				}}
			/>
			<ScrollView style={styles.page}>
				<View style={styles.pageHead}>
					<View>
						<Text style={styles.label}>{t("system.organisation")}</Text>
						<Text style={styles.h1}>{t("system.title")}</Text>
						<Text style={[styles.text, styles.pageSub]}>{t("system.sub")}</Text>
					</View>
					<View
						style={[styles.chip, styles.chipOutline, { alignSelf: "flex-end" }]}
					>
						<Icon name="shield" size={14} color={colors.text} />
						<Text style={styles.chipText}>{t("system.role")}</Text>
					</View>
				</View>

				<View style={styles.card}>
					<View style={styles.cardHead}>
						<Text style={styles.h2}>{t("system.clinics")}</Text>
						<Pressable
							style={({ hovered, pressed }) => [
								styles.btn,
								styles.btnPrimary,
								styles.btnSm,
								(hovered || pressed) && styles.btnPrimaryPressed,
							]}
							onPress={() => setCreating(true)}
							accessibilityRole="button"
						>
							<Icon name="plus" size={18} color={colors.textInverse} />
							<Text
								style={[
									styles.btnText,
									styles.btnPrimaryText,
									styles.btnSmText,
								]}
							>
								{t("system.createClinic")}
							</Text>
						</Pressable>
					</View>

					<View style={{ paddingHorizontal: 24, paddingVertical: 16 }}>
						<SearchBar
							placeholderText={t("system.searchClinic")}
							onChangeText={setSearch}
						/>
					</View>

					<View style={styles.table}>
						<View style={styles.tableHead}>
							<Text style={[styles.th, { flex: 2 }]}>
								{t("system.column.clinic")}
							</Text>
							<Text style={styles.th}>{t("system.column.admin")}</Text>
							<Text style={styles.th}>{t("system.column.users")}</Text>
							<Text style={styles.th}>{t("system.column.retention")}</Text>
							<Text style={styles.th}>{t("system.column.state")}</Text>
							<Text style={styles.th} />
						</View>

						{clinics.map((clinic) => (
							<View key={clinic.id} style={styles.tableRow}>
								{/* Clinic name and address stacked vertically */}
								<View style={[styles.td, { flex: 2 }]}>
									<Text style={styles.rowLink}>{clinic.name}</Text>
									<Text style={[styles.small, styles.muted]}>
										{clinic.address}
									</Text>
								</View>

								<View style={styles.td}>
									<Text style={styles.text}>{clinic.adminName ?? "–"}</Text>
								</View>

								<View style={styles.td}>
									<Text style={styles.text}>{clinic.userCount}</Text>
								</View>

								<View style={styles.td}>
									<Text style={styles.text}>
										{t("system.years", { count: clinic.retentionPeriod })}
									</Text>
								</View>

								<View style={styles.td}>
									<Chip
										label={t(`clinicState.${clinic.state}`)}
										tone={stateTones[clinic.state]}
										dot
									/>
								</View>
								<View style={[styles.td, { alignItems: "flex-end" }]}>
									<Pressable
										style={({ hovered, pressed }) => [
											styles.btn,
											styles.btnGhost,
											styles.btnSm,
											(hovered || pressed) && styles.btnGhostPressed,
										]}
										onPress={() => setEditing(clinic)}
										accessibilityRole="button"
										accessibilityLabel={t("system.editNamed", {
											name: clinic.name,
										})}
									>
										<Icon name="edit" size={16} color={colors.text} />
										<Text
											style={[
												styles.btnText,
												styles.btnGhostText,
												styles.btnSmText,
											]}
										>
											{t("system.edit")}
										</Text>
									</Pressable>
								</View>
							</View>
						))}

						{loadError ? (
							<Text style={[styles.td, styles.muted]}>
								{t("system.loadError")}
							</Text>
						) : clinics.length === 0 ? (
							<Text style={[styles.td, styles.muted]}>{t("system.empty")}</Text>
						) : null}
					</View>
				</View>
			</ScrollView>
			{creating && (
				<CreateClinicDialog
					onClose={() => setCreating(false)}
					onCreated={() => {
						setCreating(false);
						setMessage("created");
						setReload((n) => n + 1);
					}}
				/>
			)}
			{editing && (
				<EditClinicDialog
					clinic={editing}
					onClose={() => setEditing(null)}
					onSaved={() => {
						setEditing(null);
						setMessage("saved");
						setReload((n) => n + 1);
					}}
					onDeactivated={() => {
						setEditing(null);
						setMessage("deactivated");
						setReload((n) => n + 1);
					}}
				/>
			)}
			{message === "created" && (
				<StatusMessage
					title={t("createClinic.createdTitle")}
					text={t("createClinic.createdText")}
					onHide={hideMessage}
				/>
			)}
			{message === "saved" && (
				<StatusMessage
					title={t("editClinic.savedTitle")}
					onHide={hideMessage}
				/>
			)}
			{message === "deactivated" && (
				<StatusMessage
					title={t("editClinic.deactivatedTitle")}
					onHide={hideMessage}
				/>
			)}
		</View>
	);
}
