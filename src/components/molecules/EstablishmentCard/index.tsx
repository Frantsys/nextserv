import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Heart, MapPin, Star, Store } from "lucide-react-native";
import { Badge } from "@/components/atoms/Badge";
import { Txt } from "@/components/atoms/Txt";
import { formatAddress, formatDistance, formatPrice, formatRating } from "@/format";
import { colors, shadows } from "@/theme";
import { EstablishmentSearchResultDto } from "@/types";

const subtle = colors.subtle_foreground["DEFAULT"];

type EstablishmentCardProps = {
    item: EstablishmentSearchResultDto
    favorite: boolean
    /** Mouse sobre o card, para destacar o pino no mapa. */
    onHoverChange?: (hovered: boolean) => void
}

export function EstablishmentCard({ item, favorite, onHoverChange }: EstablishmentCardProps) {
    const router = useRouter();
    const [hovered, setHovered] = useState(false);
    const price = item.services.length > 0 && formatPrice(Math.min(...item.services.map((service) => service.price)));
    const distance = item.proximity_meters !== null && formatDistance(item.proximity_meters);

    function hover(value: boolean) {
        setHovered(value);
        onHoverChange?.(value);
    }

    return (
        <Pressable
            onPress={() => router.push({ pathname: "/establishment/[id]", params: { id: item.id } })}
            onHoverIn={() => hover(true)}
            onHoverOut={() => hover(false)}
            accessibilityRole="button"
            accessibilityLabel={[
                item.displayName,
                favorite && "favorito",
                item.rating === null ? "sem avaliações" : `nota ${formatRating(item.rating)}`,
                item.category,
                price && `a partir de ${price}`,
                formatAddress(item.address),
                distance,
            ].filter(Boolean).join(", ")}
            style={({ pressed }) => [styles.card, hovered && styles.hovered, pressed && styles.pressed]}
        >
            <View style={styles.row}>
                <View style={styles.icon}>
                    <Store size={24} color={colors.primary["DEFAULT"]} />
                </View>
                <View style={styles.main}>
                    <View style={styles.name}>
                        <Txt variant="h3" numberOfLines={1} style={styles.shrink}>{item.displayName}</Txt>
                        {favorite && <Heart size={20} color={colors.primary["DEFAULT"]} fill={colors.primary["DEFAULT"]} />}
                    </View>
                    <View style={styles.inline}>
                        <Star size={14} color={colors.rating["DEFAULT"]} fill={colors.rating["DEFAULT"]} />
                        <Txt variant="bodySm" color={subtle}>{item.rating === null ? "Novo" : formatRating(item.rating)} · {item.category}</Txt>
                    </View>
                </View>
                {price && (
                    <View style={styles.price}>
                        <Txt variant="bodySm" color={subtle}>a partir de</Txt>
                        <Txt variant="h3">{price}</Txt>
                    </View>
                )}
            </View>
            <View style={styles.row}>
                <View style={[styles.inline, styles.main]}>
                    <MapPin size={16} color={subtle} />
                    <Txt variant="bodySm" color={subtle} numberOfLines={1} style={styles.shrink}>{formatAddress(item.address)}</Txt>
                </View>
                {distance && <Txt variant="label">{distance}</Txt>}
            </View>
            {item.tags.length > 0 && (
                <View style={styles.badges}>
                    {item.tags.map((tag) => <Badge key={tag} tag={tag} />)}
                </View>
            )}
        </Pressable>
    );
}

export function EstablishmentCardSkeletons({ count, label }: { count: number; label: string }) {
    return (
        <View style={styles.skeletons} accessible accessibilityLabel={label} role="status">
            {Array.from({ length: count }, (_, i) => <EstablishmentCardSkeleton key={i} />)}
        </View>
    );
}

function EstablishmentCardSkeleton() {
    return (
        <View style={[styles.card, styles.skeleton]}>
            <View style={styles.row}>
                <View style={[styles.icon, styles.block]} />
                <View style={[styles.main, styles.blocks]}>
                    <View style={[styles.block, { width: 96, height: 16 }]} />
                    <View style={[styles.block, { width: 80, height: 12 }]} />
                </View>
                <View style={[styles.price, styles.blocks]}>
                    <View style={[styles.block, { width: 64, height: 12 }]} />
                    <View style={[styles.block, { width: 72, height: 16 }]} />
                </View>
            </View>
            <View style={[styles.block, { width: "60%", height: 12 }]} />
            <View style={[styles.block, { width: "45%", height: 20 }]} />
        </View>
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
    icon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    name: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    shrink: {
        flexShrink: 1,
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    price: {
        alignItems: "flex-end",
    },
    badges: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    skeletons: {
        gap: 12,
    },
    skeleton: {
        height: 144,
    },
    blocks: {
        gap: 8,
    },
    block: {
        borderRadius: 4,
        backgroundColor: colors.selected["DEFAULT"],
    },
});
