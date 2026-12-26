import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Head from "expo-router/head";
import { ChevronLeft, SearchX } from "@/icons";
import { IconButton } from "@/components/atoms/IconButton";
import { Skeleton } from "@/components/atoms/Skeleton";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { AppHeader } from "@/components/organisms/AppHeader";
import { publicPinsOf } from "@/components/organisms/Map/shared";
import { PublicPlaceInfo } from "@/components/organisms/PublicPlaceInfo";
import { MapLayout } from "@/components/templates/MapLayout";
import { useDesktop } from "@/hooks/useDesktop";
import { useLocation } from "@/hooks/useLocation";
import { usePublicPlaces } from "@/services/publicServices";

/** Um órgão público, com os outros no mapa. */
export function PublicPlacePage() {
    const router = useRouter();
    const desktop = useDesktop();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, error, retry } = usePublicPlaces();
    const { coords } = useLocation();
    const [frames, setFrames] = useState(0);
    const place = data?.find((other) => other.id === id);
    // só os do mesmo tipo: quem abre uma delegacia não procura um posto de saúde
    const pins = publicPinsOf(data?.filter(({ type }) => type === place?.type) ?? [], id);
    const focus = pins.find((pin) => pin.selected);

    // na mesma tela, para o mapa ir de um órgão ao outro sem recomeçar
    function select(next: string) {
        setFrames((count) => count + 1);
        router.setParams({ id: next });
    }

    const goHome = () => router.dismissTo("/(tabs)/home");

    return (
        <View style={styles.screen}>
            {Platform.OS === "web" && place && <Head><title>{`${place.name} · NextServ`}</title></Head>}
            {desktop && <AppHeader />}
            <MapLayout
                pins={pins}
                around={focus}
                fit={!!focus}
                frameKey={frames}
                onPinPress={select}
                you={coords}
                mapHeight={320}
                contentKey={id}
                controls={
                    <View style={styles.back}>
                        <IconButton icon={ChevronLeft} label="Voltar" onPress={() => (router.canGoBack() ? router.back() : goHome())} />
                    </View>
                }
            >
                {place ? (
                    <PublicPlaceInfo place={place} />
                ) : data ? (
                    <EmptyState
                        icon={SearchX}
                        level={1}
                        title="Serviço público não encontrado"
                        text="Ele pode ter saído do NextServ."
                        action={{ label: "Voltar ao início", onPress: goHome }}
                    />
                ) : error ? (
                    <LoadError error={error} onRetry={retry} level={1} />
                ) : (
                    <View style={styles.loading} accessible accessibilityLabel="Carregando serviço público" role="status">
                        <Skeleton width="80%" height={64} radius={16} />
                        <Skeleton width="100%" height={48} radius={12} />
                        <Skeleton width="100%" height={48} radius={12} />
                    </View>
                )}
            </MapLayout>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    back: {
        alignSelf: "flex-start",
    },
    loading: {
        gap: 16,
    },
});
