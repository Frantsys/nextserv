import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Heart, MapPin, Search } from "lucide-react-native";
import { useFavoriteIds } from "@/favorites";
import { EstablishmentCard } from "@/components/molecules/EstablishmentCard";
import { InputGroup } from "@/components/molecules/InputGroup";
import { ESTABLISHMENTS } from "@/mocks";
import { assets, colors, fonts, opacities } from "@/theme";

export default function SearchScreen() {
    const insets = useSafeAreaInsets();
    const [query, setQuery] = useState("");
    const [onlyFavorites, setOnlyFavorites] = useState(false);
    const favorites = useFavoriteIds();

    const normalized = query.trim().toLowerCase();
    const results = ESTABLISHMENTS.filter((item) =>
        (!onlyFavorites || favorites.includes(item.id)) && (
            item.displayName.toLowerCase().includes(normalized) ||
            item.category.toLowerCase().includes(normalized) ||
            item.services.some((service) => service.name.toLowerCase().includes(normalized))
        )
    );

    return (
        <View style={styles.container}>
            <Image source={assets.mapBackground} style={styles.map} contentFit="cover" />
            <View style={styles.pin}>
                <MapPin size={28} color={colors.white["DEFAULT"]} fill={colors.primary["DEFAULT"]} />
            </View>

            <View style={[styles.controls, { top: insets.top + 24 }]}>
                <View style={styles.searchBar}>
                    <InputGroup
                        value={query}
                        onChangeText={setQuery}
                        placeholder="Pesquisar serviço ou local"
                        placeholderTextColor={colors.subtle_foreground["DEFAULT"]}
                        style={styles.input}
                        leftElements={<Search size={20} color={colors.subtle_foreground["DEFAULT"]} />}
                    />
                </View>
                <Pressable style={styles.locate} onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Usar minha localização">
                    <MapPin size={28} color={colors.white["DEFAULT"]} fill={colors.unavailable_accent["DEFAULT"]} />
                </Pressable>
            </View>

            <View style={styles.sheet}>
                <ScrollView contentContainerStyle={styles.sheetContent}>
                    <View style={styles.titleRow}>
                        <Text style={styles.title}>
                            Exibindo {results.length} {results.length === 1 ? "resultado" : "resultados"}
                        </Text>
                        <Pressable
                            onPress={() => setOnlyFavorites((v) => !v)}
                            style={[styles.chip, onlyFavorites && styles.chipActive]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: onlyFavorites }}
                            accessibilityLabel="Mostrar só favoritos"
                        >
                            <Heart
                                size={14}
                                color={onlyFavorites ? colors.white["DEFAULT"] : colors.primary["DEFAULT"]}
                                fill={onlyFavorites ? colors.white["DEFAULT"] : "none"}
                            />
                            <Text style={[styles.chipText, onlyFavorites && { color: colors.white["DEFAULT"] }]}>Favoritos</Text>
                        </Pressable>
                    </View>
                    {results.length === 0 && <Text style={styles.empty}>Nenhum local encontrado.</Text>}
                    {results.map((item) => (
                        <EstablishmentCard key={item.id} item={item} favorite={favorites.includes(item.id)} />
                    ))}
                </ScrollView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background["DEFAULT"],
    },
    map: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 380,
    },
    pin: {
        position: "absolute",
        left: "70%",
        top: 158,
    },
    controls: {
        position: "absolute",
        left: 36,
        right: 36,
        zIndex: 2,
        gap: 12,
        alignItems: "flex-end",
    },
    searchBar: {
        alignSelf: "stretch",
        borderRadius: 32,
        backgroundColor: colors.white["DEFAULT"],
        shadowColor: colors.shadow["DEFAULT"],
        shadowOpacity: opacities.shadow.medium,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    input: {
        minHeight: 48,
    },
    locate: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.white["DEFAULT"],
        shadowColor: colors.shadow["DEFAULT"],
        shadowOpacity: opacities.shadow.medium,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    sheet: {
        flex: 1,
        marginTop: 355,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        shadowColor: colors.shadow["DEFAULT"],
        shadowOpacity: opacities.shadow.soft,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -2 },
        elevation: 4,
    },
    sheetContent: {
        paddingHorizontal: 32,
        paddingTop: 32,
        paddingBottom: 140,
        gap: 20,
    },
    title: {
        fontFamily: fonts.sans.medium,
        fontSize: 16,
        color: colors.foreground["DEFAULT"],
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingBottom: 8,
    },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.primary["DEFAULT"],
    },
    chipActive: {
        backgroundColor: colors.primary["DEFAULT"],
    },
    chipText: {
        fontFamily: fonts.sans.medium,
        fontSize: 13,
        color: colors.primary["DEFAULT"],
    },
    empty: {
        fontFamily: fonts.sans.regular,
        fontSize: 14,
        color: colors.muted_foreground["DEFAULT"],
    },
});
