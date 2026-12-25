import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Store } from "@/icons";
import { Txt } from "@/components/atoms/Txt";
import { AccountButton } from "@/components/organisms/AccountButton";
import { EmptyState } from "@/components/molecules/EmptyState";
import { Notice } from "@/components/molecules/Notice";
import { EstablishmentList } from "@/components/organisms/EstablishmentList";
import { pinOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { useEstablishments } from "@/services/establishments";
import { useLocation } from "@/hooks/useLocation";
import { colors } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";

export function HomePage() {
    const router = useRouter();
    const desktop = useDesktop();
    const { granted, coords, locating, request } = useLocation();
    const search = useEstablishments({ coords }, !locating);
    const { items, total } = search;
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
                            {total === 1 ? "1 local perto de você" : `${total} locais, do mais perto ao mais distante`}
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
            <EstablishmentList
                search={search}
                empty={<EmptyState icon={Store} title="Nenhum local por aqui ainda" />}
                onHover={setHoveredId}
            />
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
});
