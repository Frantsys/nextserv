import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, SearchX } from "lucide-react-native";
import { IconButton } from "@/components/atoms/IconButton";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { AppHeader } from "@/components/organisms/AppHeader";
import { Booking } from "@/components/organisms/Booking";
import { EstablishmentInfo } from "@/components/organisms/EstablishmentInfo";
import { pinOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { useDesktop } from "@/hooks/useDesktop";
import { useLocation } from "@/hooks/useLocation";
import { ReturnParams } from "@/services/auth";
import { useEstablishment } from "@/services/establishments";
import { useFavoriteIds } from "@/services/favorites";

export function EstablishmentPage() {
    const router = useRouter();
    const desktop = useDesktop();
    const { id, service: serviceId, day, time } = useLocalSearchParams<ReturnParams & { id: string }>();
    const { data, error, retry } = useEstablishment(id);
    const favoriteIds = useFavoriteIds();
    const { coords } = useLocation();
    // 400 é um id malformado, vindo de um link
    const notFound = error?.status === 404 || error?.status === 400;
    const item = notFound ? undefined : data;
    const service = item?.services.find((s) => s.id === serviceId);

    const goHome = () => router.dismissTo("/(tabs)/home");
    const back = () => (router.canGoBack() ? router.back() : goHome());
    const closeBooking = () =>
        router.canGoBack() ? router.back() : router.replace({ pathname: "/establishment/[id]", params: { id } });

    return (
        <View style={styles.screen}>
            {desktop && <AppHeader />}
            <MapLayout
                pins={item ? [pinOf(item, true)] : []}
                you={coords}
                mapHeight={320}
                controls={
                    <View style={styles.back}>
                        <IconButton icon={ChevronLeft} label="Voltar" onPress={back} />
                    </View>
                }
                aside={item && service && (
                    <Booking key={service.id} item={item} service={service} initialDay={day} initialTime={time} onClose={closeBooking} />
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
                    <EstablishmentInfo item={item} favoriteIds={favoriteIds} serviceId={service?.id} />
                ) : error ? (
                    <LoadError error={error} onRetry={retry} level={1} />
                ) : (
                    <EstablishmentCardSkeletons count={1} label="Carregando estabelecimento" />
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
