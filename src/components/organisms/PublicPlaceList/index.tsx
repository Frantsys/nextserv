import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BookOpen, SearchX } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { Txt } from "@/components/atoms/Txt";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LinkRow } from "@/components/molecules/LinkRow";
import { LoadError } from "@/components/molecules/LoadError";
import { PublicPlaceCard } from "@/components/molecules/PublicPlaceCard";
import { useDesktop } from "@/hooks/useDesktop";
import { usePublicPlaces } from "@/services/publicServices";
import { colors } from "@/theme";
import { PublicPlaceType } from "@/types";
import { PLACE_TYPES, searchPlaces } from "@/utils/publicPlace";

const PAGE_SIZE = 20;

type PublicPlaceListProps = {
    search: ReturnType<typeof usePublicPlaces>
    results: ReturnType<typeof searchPlaces>
    text: string
    type?: PublicPlaceType
    onType: (type?: PublicPlaceType) => void
    onClear: () => void
    onHover: (id: string | null) => void
}

/** Os órgãos públicos em Explorar: tipos, guias e lista. */
export function PublicPlaceList({ search: { data, error, retry }, results, text, type, onType, onClear, onHover }: PublicPlaceListProps) {
    const router = useRouter();
    const desktop = useDesktop();
    const listing = `${text} ${type}`;
    const [more, setMore] = useState({ listing, count: PAGE_SIZE });
    const count = more.listing === listing ? more.count : PAGE_SIZE;

    const types = (Object.keys(PLACE_TYPES) as PublicPlaceType[]).map((key) => {
        const { label, icon: Icon } = PLACE_TYPES[key];
        const selected = key === type;
        const color = selected ? colors.white["DEFAULT"] : colors.foreground["DEFAULT"];
        return (
            <Chip key={key} selected={selected} onPress={() => onType(selected ? undefined : key)} accessibilityLabel={label} style={styles.chip}>
                <Icon size={20} color={color} />
                <Txt variant="label" color={color}>{label}</Txt>
            </Chip>
        );
    });

    return (
        <>
            <View accessibilityLiveRegion="polite">
                {results.length > 0 && (
                    <Txt variant="h1" level={1}>{results.length} {results.length === 1 ? "resultado" : "resultados"}</Txt>
                )}
            </View>
            <View role="group" aria-label="Tipo de serviço público">
                {/* no celular, uma fileira só: quebradas, empurrariam a lista para fora da tela */}
                {desktop ? <View style={styles.chips}>{types}</View> : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.row}>
                        {types}
                    </ScrollView>
                )}
            </View>
            <LinkRow icon={BookOpen} title="Como fazer" text="Documentos, custo e onde ir" onPress={() => router.push("/public/guides")} />
            {!data && !error && <EstablishmentCardSkeletons count={4} label="Carregando serviços públicos" />}
            {error && <LoadError error={error} onRetry={retry} compact={!!data} level={1} />}
            {data && results.length === 0 && (
                <EmptyState
                    icon={SearchX}
                    level={1}
                    title="Nenhum serviço público encontrado"
                    text="Tente outro nome, bairro ou tipo de serviço."
                    action={{ label: "Limpar busca", onPress: onClear }}
                />
            )}
            {results.slice(0, count).map(({ place, distance }) => (
                <PublicPlaceCard
                    key={place.id}
                    place={place}
                    distance={distance}
                    onOpen={() => router.push({ pathname: "/public/[id]", params: { id: place.id } })}
                    onHoverChange={(hovered) => onHover(hovered ? place.id : null)}
                />
            ))}
            {results.length > count && (
                <Button variant="outline" label="Mostrar mais" onPress={() => setMore({ listing, count: count + PAGE_SIZE })} />
            )}
        </>
    );
}

const styles = StyleSheet.create({
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    // até a borda da folha, para mostrar que há mais ao lado; a folga vertical é do anel de foco
    bleed: {
        flexGrow: 0,
        marginHorizontal: -24,
    },
    row: {
        gap: 8,
        paddingVertical: 4,
        paddingHorizontal: 24,
    },
    chip: {
        height: 44,
        flexDirection: "row",
        gap: 8,
        paddingHorizontal: 16,
        borderRadius: 32,
    },
});
