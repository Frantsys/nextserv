import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Store } from "lucide-react-native";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { AccountButton } from "@/components/molecules/AccountButton";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EstablishmentCard, EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { Notice } from "@/components/molecules/Notice";
import { pinOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { useEstablishments } from "@/establishments";
import { useFavoriteIds } from "@/favorites";
import { useLocation } from "@/location";
import { colors } from "@/theme";
import { useDesktop } from "@/useDesktop";

export default function Home() {
    const router = useRouter();
    const desktop = useDesktop();
    const [favorites] = useFavoriteIds();
    const { granted, coords, locating, request } = useLocation();
    const { items, total, loading, error, loadMore, retry } = useEstablishments({ coords }, !locating);
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    return (
        <MapLayout
            pins={(items ?? []).map((item) => pinOf(item, item.id === hoveredId))}
            you={coords}
            onPinPress={(id) => router.push({ pathname: "/establishment/[id]", params: { id } })}
            mapHeight={260}
            hasTabBar
        >
            <View style={styles.top}>
                <View style={styles.heading}>
                    <Txt variant="h1" level={1}>{coords || locating ? "Locais próximos" : "Locais"}</Txt>
                    {coords && total > 0 && (
                        <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>
                            {total} {total === 1 ? "local" : "locais"} perto de você
                        </Txt>
                    )}
                </View>
                {!desktop && <AccountButton />}
            </View>
            {granted === false && (
                <Notice
                    type="info"
                    message="Ative a localização para ver o que está mais perto."
                    action={{ label: "Ativar localização", onPress: request }}
                />
            )}
            {granted && !coords && !locating && (
                <Notice
                    type="info"
                    message="Não foi possível obter sua localização."
                    action={{ label: "Tentar de novo", onPress: request }}
                />
            )}
            {!items && !error && <EstablishmentCardSkeletons count={4} label="Carregando locais" />}
            {items?.length === 0 && !error && <EmptyState icon={Store} title="Nenhum local por aqui ainda" />}
            {items && items.length > 0 && (
                <View style={styles.list}>
                    {items.map((item) => (
                        <EstablishmentCard
                            key={item.id}
                            item={item}
                            favorite={favorites.includes(item.id)}
                            onHoverChange={(hovered) => setHoveredId(hovered ? item.id : null)}
                        />
                    ))}
                </View>
            )}
            {error && <LoadError error={error} onRetry={retry} compact={!!items?.length} />}
            {items && !error && items.length < total && (
                <Button variant="outline" label="Mostrar mais" disabled={loading} onPress={loadMore} />
            )}
        </MapLayout>
    );
}

const styles = StyleSheet.create({
    top: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    heading: {
        flex: 1,
        gap: 4,
    },
    list: {
        gap: 12,
    },
});
