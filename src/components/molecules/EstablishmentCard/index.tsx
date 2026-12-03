import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Heart, Store } from "lucide-react-native";
import { colors, fonts, opacities } from "@/theme";
import { EstablishmentSearchResultDto, TagType } from "@/types";

const TAG_LABELS: Record<TagType, string> = {
    closer: "Mais próximo",
    best_price: "Melhor preço",
    best_rating: "Melhor avaliado",
};

const METERS_PER_KM = 1000;

function formatDistance(meters: number) {
    return meters < METERS_PER_KM ? `${meters}m` : `${(meters / METERS_PER_KM).toFixed(1).replace(".", ",")}km`;
}

export function EstablishmentCard({ item, favorite = false }: { item: EstablishmentSearchResultDto; favorite?: boolean }) {
    const router = useRouter();
    const { street, district, number } = item.address;
    return (
        <Pressable
            onPress={() => router.push({ pathname: "/establishment/[id]", params: { id: item.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Ver detalhes de ${item.displayName}`}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
            <View style={styles.top}>
                <View style={styles.icon}>
                    <Store size={26} color={colors.primary["DEFAULT"]} strokeWidth={1.8} />
                </View>
                <Text style={styles.name} numberOfLines={1}>{item.displayName}</Text>
                {favorite && (
                    <Heart size={18} color={colors.primary["DEFAULT"]} fill={colors.primary["DEFAULT"]} accessibilityLabel="Favorito" />
                )}
                {item.tags[0] && (
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{TAG_LABELS[item.tags[0]]}</Text>
                    </View>
                )}
            </View>
            <View style={styles.footer}>
                <Text style={styles.address}>{street} - {district}, {number}</Text>
                <Text style={styles.distance}>{formatDistance(item.proximity_meters)} de distância</Text>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: 16,
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        shadowColor: colors.shadow["DEFAULT"],
        shadowOpacity: opacities.shadow.subtle,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
    },
    pressed: {
        opacity: opacities.pressed,
    },
    top: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    icon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    name: {
        flex: 1,
        fontFamily: fonts.sans.medium,
        fontSize: 16,
        color: colors.foreground["DEFAULT"],
    },
    badge: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 4,
        backgroundColor: colors.badge["DEFAULT"],
    },
    badgeText: {
        fontFamily: fonts.sans.medium,
        fontSize: 12,
        color: colors.badge_foreground["DEFAULT"],
    },
    footer: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
    },
    address: {
        flexShrink: 1,
        fontFamily: fonts.sans.regular,
        fontSize: 12,
        color: colors.subtle_foreground["DEFAULT"],
    },
    distance: {
        fontFamily: fonts.sans.medium,
        fontSize: 12,
        color: colors.foreground["DEFAULT"],
    },
});
