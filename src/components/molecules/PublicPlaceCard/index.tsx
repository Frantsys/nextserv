import { StyleSheet, View } from "react-native";
import { MapPin } from "@/icons";
import { IconTile } from "@/components/atoms/IconTile";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { PublicPlace } from "@/types";
import { formatDistance } from "@/utils/format";
import { NOT_INFORMED, PLACE_TYPES } from "@/utils/publicPlace";

const subtle = colors.subtle_foreground["DEFAULT"];

type PublicPlaceCardProps = {
    place: PublicPlace
    /** Em metros; null quando não se sabe. */
    distance: number | null
    onOpen: () => void
    /** Mouse sobre o card, para destacar o pino no mapa. */
    onHoverChange: (hovered: boolean) => void
}

export function PublicPlaceCard({ place, distance, onOpen, onHoverChange }: PublicPlaceCardProps) {
    const { label, icon } = PLACE_TYPES[place.type];
    const address = place.address ?? `Endereço: ${NOT_INFORMED.toLowerCase()}`;
    return (
        <Touch
            pressedScale={0.985}
            onPress={onOpen}
            onHoverIn={() => onHoverChange(true)}
            onHoverOut={() => onHoverChange(false)}
            accessibilityRole="button"
            accessibilityLabel={[place.name, label, address, distance !== null && formatDistance(distance)].filter(Boolean).join(", ")}
            style={({ hovered, pressed }) => [styles.card, hovered && styles.hovered, pressed && styles.pressed]}
        >
            <View style={styles.row}>
                <IconTile icon={icon} />
                <View style={styles.main}>
                    <Txt variant="h3" numberOfLines={2}>{place.name}</Txt>
                    <Txt variant="bodySm" color={subtle}>{label}</Txt>
                </View>
            </View>
            <View style={styles.row}>
                <View style={styles.address}>
                    <MapPin size={16} color={subtle} style={styles.icon} />
                    <Txt variant="bodySm" color={subtle} numberOfLines={1} style={styles.shrink}>{address}</Txt>
                </View>
                {distance !== null && <Txt variant="label">{formatDistance(distance)}</Txt>}
            </View>
        </Touch>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: 12,
        // a borda conta no tamanho: 15 + 1 = 16
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.card,
    },
    hovered: {
        borderColor: colors.primary["DEFAULT"],
        boxShadow: shadows.float,
    },
    pressed: {
        backgroundColor: colors.page["DEFAULT"],
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    address: {
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    icon: {
        flexShrink: 0,
    },
    shrink: {
        flexShrink: 1,
    },
});
