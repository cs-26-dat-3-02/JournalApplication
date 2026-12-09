import type { ComponentRef, RefObject } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { colors, shadows, styles } from "../../../styles";
import { FOOT_ASPECT, footDrawing } from "../../assets/feet";
import Chip from "../../components/Chip";
import Icon from "../../components/Icon";
import SymbolIcon from "../../components/SymbolIcon";
import { t } from "../../i18n";
import type { View as FootView, Point } from "../../types/common";
import type { RegistrationType } from "../../types/finding";
import type { Side } from "../../types/foot";
import type { JournalNote } from "../../types/journal";
import type { Patient } from "../../types/organisation";
import { formatDate } from "../../utils/format";

/** The part that step 3, 4 and 5 of a new note have in common. **/

export const sides: Side[] = ["right", "left"];
export const views: FootView[] = ["top", "sole"];
export const sideNames: Record<Side, string> = {
    right: "Højre fod",
    left: "Venstre fod",
};
export const viewNames: Record<FootView, string> = {
    top: "Overside",
    sole: "Underside",
};

/* The size of the image of a foot is drawn at on steps 3 and 4. Positions are saved as fractions, so it can change. */
export const canvasWidth = 360;
export const canvasHeight = 504;

/* How a registration is named. Short in lists, long in the headings of steps 4 and 5. */
export const registrationNames: Record<
    RegistrationType,
    { short: string; long: string }
> = {
    first: { short: "Ny", long: "Nyt fund" },
    continued: { short: "Fortsat", long: "Fortsat fund" },
    resolved: { short: "Afsluttet", long: "Afsluttet fund" },
    recurred: { short: "Vendt tilbage", long: "Fund vendt tilbage" },
};

function formatTime(iso: string): string {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

/* The small icons of the wireframe. They take the color of the 'color' prop. */
const uiIcons = {
    trash:
        '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3"/>',
    camera:
        '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.5"/>',
    sparkle:
        '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></g>',
};

export function UiIcon({
    name,
    color,
    size = 20,
}: {
    name: keyof typeof uiIcons;
    color: string;
    size?: number;
}) {
    const xml = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${uiIcons[name]}</svg>`;
    return <SvgXml xml={xml} width={size} height={size} color={color}/>;
}

/* The top of every step. May be deleted later. */
export function PageHead({
    note,
    title,
    subtitle,
    savedAt,
}: {
    note: JournalNote;
    title: string;
    subtitle: string;
    /* When the last draft was saved */
    savedAt?: string;
}) {
    return (
        <View style={styles.flowhead}>
            <View style={{ flexShrink: 1, maxWidth: 700 }}>
                <Text style={[styles.label, { marginBottom: 6 }]}>
                    Ny notering · {formatDate(note.createdDate)}
                </Text>
                <Text style={[styles.h1, { fontSize: 26 }]}>{title}</Text>
                <Text style={[styles.text, styles.muted, { marginTop: 6 }]}>
                    {subtitle}
                </Text>
            </View>
            <View style={styles.row}>
                <Chip label={t("noteState.draft")} tone="draft" dot />
                {savedAt && (
                    <View style={styles.draftState}>
                        <Icon name="clock" color={colors.textMuted} size={18} />
                        <Text style={styles.draftStateText}>
                            Gemt automatisk {formatTime(savedAt)}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

/** Choose one of for images of the foot. The number on a picture is given by "badge". 
    A dashed border means the image has not been created in the note yet. **/
export function FootTabs({
    patient,
    note,
    side,
    view,
    onSelect,
    badge,
}: {
    patient: Patient;
    note: JournalNote;
    side: Side;
    view: FootView;
    onSelect: (side: Side, view: FootView ) => void;
    badge: (side: Side, view: FootView ) => number;
}) {
    function exists(tabSide: Side, tabView: FootView): boolean {
        const foot = patient.feet.find((candidate) => candidate.side === tabSide);
        return note.overviewImages.some(
            (image) => image.footId === foot?.id && image.view === tabView,
        );
    }
    return (
        <View style={[styles.row, { gap: 24 }]}>
            {sides.map((tabSide) => (
                <View key={tabSide} style={{ gap: 6}}>
                    <Text style={styles.label}>{sideNames[tabSide]}</Text>
                    <View style={{ flexDirection: "row", gap: 6 }}>
                        {views.map((tabView) => {
                            const on = side === tabSide && view === tabView;
                            const count = badge(tabSide, tabView);
                            return(
                                <Pressable
                                    key={tabView}
                                    accessibilityLabel={`${sideNames[tabSide]} - ${viewNames[tabView]}`}
                                    onPress={() => onSelect(tabSide, tabView)}
                                    style={{ alignItems: "center", gap: 4}}
                                >
                                    <View
                                        style={{
                                            width: 52,
                                            height: 74,
                                            borderWidth: 1.5,
                                            borderStyle: exists(tabSide, tabView)
                                                ? "solid"
                                                : "dashed",
                                            borderColor: on ? colors.accent : colors.borderStrong,
                                            borderRadius: 10,
                                            backgroundColor: on ? colors.accentSoft : colors.surface,
                                        }}
                                    >
                                        <Image
                                            source={footDrawing(tabSide, tabView)}
                                            resizeMode="contain"
                                            style={{ width: "100%", height: "100%"}}
                                        />
                                        {count > 0 && (
                                            <View
                                                style={{
                                                    position: "absolute",
                                                    top: -8,
                                                    right: -8,
                                                    minWidth: 22,
                                                    height: 22,
                                                    paddingHorizontal: 5,
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 11,
                                                    backgroundColor: colors.accent,
                                                }}
                                            >
                                                <Text
                                                    style={[
                                                        styles.xs,
                                                        { fontWeight: "700", color: colors.textInverse },
                                                    ]}
                                                >
                                                    {count}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                    <Text
                                        style={[
                                            styles.xs,
                                            {
                                                fontWeight: "700",
                                                color: on ? colors.textStrong : colors.textMuted,
                                            },
                                        ]}
                                    >
                                        {viewNames[tabView]}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>
            ))}
        </View>
    );
}

export interface CanvasMarker {
    id: number;
    position: Point;
    icon: string;
    /* The marker of the finding that is open. */
    selected?: boolean;
}

/** The image of a foot with the findings marked on it. The photo if there is one, otherwise the drawing.
    "onPress" gets the tapped position of the image. Markers can be made pressable with
    "onPressMarker". Without it they let taps through to the image. **/
export function FootCanvas({
    side,
    view,
    photoUrl,
    width = canvasWidth,
    height = canvasHeight,
    markers,
    highlight = false,
    onPress,
    onPressMarker,
    canvasRef,
    testId,
    children,
}: {
    side: Side;
    view: FootView;
    photoUrl?: string | null;
    width?: number;
    height?: number;
    markers: CanvasMarker[];
    /* Orange frame, e.g. while something is being placed. */
    highlight?: boolean;
    onPress?: (position: Point) => void;
    onPressMarker?: (id: number) => void;
    canvasRef?: RefObject<ComponentRef<typeof View> | null>;
    testId?: string;
    children?: React.ReactNode;
}) {
    const size = Math.round(width / 10);
    return (
        <Pressable
            ref={canvasRef}
            testID={testId}
            disabled={!onPress}
            accessibilityLabel={`${sideNames[side]} - ${viewNames[view]}`}
            onPress={(event) => {
                if (!onPress) return;
                const native = event.nativeEvent as unknown as {
                    locationX?: number;
                    locationY?: number;
                    clientX?: number;
                    clientY?: number;
                    offsetX?: number;
                    offsetY?: number;
                };
                let px = native.locationX;
                let py = native.locationY;
                if (typeof px !== "number" || typeof py !== "number") {
                    const target = event.currentTarget as unknown as {
                        getBoundingClientRect?: () => { left: number; top: number };
                    } | null;
                    const rect = target?.getBoundingClientRect?.();
                    if (
                        rect &&
                        typeof native.clientX === "number" &&
                        typeof native.clientY === "number"
                    ) {
                        px = native.clientX - rect.left;
                        py = native.clientY - rect.top;
                    } else {
                        px = native.offsetX ?? width / 2;
                        py = native.offsetY ?? height / 2;
                    }
                }
                onPress({
                    x: Math.min(1, Math.max(0, px / width)),
                    y: Math.min(1, Math.max(0, py / height)),
                });
            }}
            style={{
                width,
                height,
                alignSelf: "center",
                borderWidth: 1.5,
                borderColor: highlight ? colors.accent : "transparent",
                borderRadius: 16,
                backgroundColor: colors.surfaceSoft,
                overflow: "hidden",
            }}
        >
            {photoUrl ? (
                <Image
                    source={{ uri: photoUrl }}
                    resizeMode="cover"
                    style={{ width: "100%", height: "100%" }}
                />
            ) : (
                <Image
                    source={footDrawing(side, view)}
                    resizeMode="contain"
                    style={{ width: "100%", height: "100%" }}
                />
            )}
            {markers.map((marker) => (
                <Pressable
                    key={marker.id}
                    disabled={!onPressMarker}
                    onPress={() => onPressMarker?.(marker.id)}
                    style={{
                        position: "absolute",
                        left: `${marker.position.x * 100}%`,
                        top: `${marker.position.y * 100}%`,
                        width: size,
                        height: size,
                        marginLeft: -size / 2,
                        marginTop: -size / 2,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: size / 3.4,
                        backgroundColor: marker.selected
                            ? colors.accentSoft
                            : colors.surface,
                        borderWidth: marker.selected ? 2 : 0,
                        borderColor: colors.accent,
                        boxShadow: shadows.raised,
                        pointerEvents: onPressMarker ? "auto" : "none",
                    }}
                >
                    <SymbolIcon
                        icon={marker.icon}
                        size={Math.round(size * 0.7)}
                    />
                </Pressable>
            ))}
            {children}
        </Pressable>
    );
}