import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Head from "expo-router/head";
import { ChevronLeft, SearchX } from "@/icons";
import { IconButton } from "@/components/atoms/IconButton";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { AppHeader } from "@/components/organisms/AppHeader";
import { Booking } from "@/components/organisms/Booking";
import { EstablishmentInfo, EstablishmentInfoSkeleton } from "@/components/organisms/EstablishmentInfo";
import { pinOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { useDesktop } from "@/hooks/useDesktop";
import { Coords, useLocation } from "@/hooks/useLocation";
import { ReturnParams } from "@/services/auth";
import { useEstablishment, useEstablishments } from "@/services/establishments";
import { useFavoriteIds } from "@/services/favorites";
import { useSchedules } from "@/services/schedules";

export function EstablishmentPage() {
    const router = useRouter();
    const desktop = useDesktop();
    const { id, service: serviceId, day, time, move } = useLocalSearchParams<ReturnParams & { id: string; move?: string }>();
    const { data, item: preview, error, retry } = useEstablishment(id);
    const favoriteIds = useFavoriteIds();
    const { coords } = useLocation();
    // 400 é um id malformado, vindo de um link
    const notFound = error?.status === 404 || error?.status === 400;
    const item = notFound ? undefined : preview;
    const agenda = useSchedules();
    const moving = agenda.data?.find((schedule) => schedule.id === move && schedule.cancelable && schedule.establishment.id === id);
    // o serviço marcado pode ter saído do local
    const service = moving?.service ?? item?.services.find((s) => s.id === serviceId);

    // os vizinhos do último local aberto, da mesma categoria: continuam no mapa enquanto o próximo carrega
    const [center, setCenter] = useState<Coords & { category: string } | null>(null);
    if (item && (item.latitude !== center?.lat || item.longitude !== center.lng || item.category !== center.category)) {
        setCenter({ lat: item.latitude, lng: item.longitude, category: item.category });
    }
    const nearby = useEstablishments({ coords: center, filters: { category: center?.category } }, center !== null);
    const pins = (nearby.items ?? []).map((other) => pinOf(other, other.id === id));
    if (item && !pins.some((pin) => pin.selected)) pins.push(pinOf(item, true));
    const focus = notFound ? undefined : pins.find((pin) => pin.selected);
    const [frames, setFrames] = useState(0);

    // na mesma tela, para o mapa ir de um local ao outro sem recomeçar
    function select(next: string) {
        setFrames((count) => count + 1);
        if (next !== id) router.setParams({ id: next, service: undefined, day: undefined, time: undefined, move: undefined });
    }

    const goHome = () => router.dismissTo("/(tabs)/home");
    const back = () => (router.canGoBack() ? router.back() : goHome());
    const closeBooking = () =>
        router.canGoBack() ? router.back() : router.replace({ pathname: "/establishment/[id]", params: { id } });

    return (
        <View style={styles.screen}>
            {Platform.OS === "web" && item && <Head><title>{`${item.displayName} · NextServ`}</title></Head>}
            {desktop && <AppHeader />}
            <MapLayout
                pins={pins}
                around={focus}
                // espera os vizinhos, para o mapa se mover uma vez só
                fit={!!focus && (nearby.items !== undefined || nearby.error !== undefined)}
                frameKey={frames}
                onPinPress={select}
                you={coords}
                mapHeight={320}
                contentKey={id}
                controls={
                    <View style={styles.back}>
                        <IconButton icon={ChevronLeft} label="Voltar" onPress={back} />
                    </View>
                }
                aside={item && service && (
                    <Booking key={moving?.id ?? service.id} item={item} service={service} initialDay={day} initialTime={time} moving={moving} onClose={closeBooking} />
                )}
            >
                {notFound ? (
                    <EmptyState
                        icon={SearchX}
                        level={1}
                        title="Estabelecimento não encontrado"
                        text="Ele pode ter saído do NextServ."
                        action={{ label: "Voltar ao início", onPress: goHome }}
                    />
                ) : item ? (
                    <>
                        {error && !data && <LoadError error={error} onRetry={retry} compact />}
                        <EstablishmentInfo item={item} favoriteIds={favoriteIds} serviceId={service?.id} />
                    </>
                ) : error ? (
                    <LoadError error={error} onRetry={retry} level={1} />
                ) : (
                    <EstablishmentInfoSkeleton />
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
});
