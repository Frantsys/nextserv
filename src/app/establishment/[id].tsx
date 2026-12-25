import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, CircleCheck, Heart, MapPin, Navigation, SearchX, Star, Store } from "lucide-react-native";
import { ApiError } from "@/api";
import { ReturnParams } from "@/auth";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { AppHeader } from "@/components/organisms/AppHeader";
import { Booking } from "@/components/organisms/Booking";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { pinOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { useEstablishment } from "@/establishments";
import { setFavorite, useFavoriteIds } from "@/favorites";
import { formatAddress, formatPrice, formatRating } from "@/format";
import { useLocation } from "@/location";
import { useSignedIn } from "@/session";
import { colors, shadows } from "@/theme";
import { showToast } from "@/toast";
import { useDesktop } from "@/useDesktop";

const subtle = colors.subtle_foreground["DEFAULT"];

export default function EstablishmentDetails() {
    const router = useRouter();
    const desktop = useDesktop();
    const signedIn = useSignedIn();
    const { id, service: serviceId, day, time } = useLocalSearchParams<ReturnParams & { id: string }>();
    const { data, error, retry } = useEstablishment(id);
    // 400 é um id malformado, vindo de um link
    const notFound = error?.status === 404 || error?.status === 400;
    const item = notFound ? undefined : data;
    const service = item?.services.find((s) => s.id === serviceId);
    const [favorites, setFavorites] = useFavoriteIds();
    const [askLogin, setAskLogin] = useState(false);
    const [savingFavorite, setSavingFavorite] = useState(false);
    const { coords } = useLocation();
    const favorite = favorites.includes(id);

    const goHome = () => router.dismissTo("/(tabs)/home");
    const back = () => (router.canGoBack() ? router.back() : goHome());
    const closeBooking = () =>
        router.canGoBack() ? router.back() : router.replace({ pathname: "/establishment/[id]", params: { id } });

    // abre o aplicativo de mapas, se houver, ou o navegador
    const openRoute = () => item && Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`,
    ).catch(() => showToast("error", "Não foi possível abrir a rota."));

    async function toggleFavorite() {
        if (!signedIn) return setAskLogin(true);
        if (savingFavorite) return;
        let failedStatus: number | null = null;
        setSavingFavorite(true);
        try {
            await setFavorite(id, !favorite);
        } catch (failure) {
            failedStatus = (failure as ApiError).status;
        }
        setSavingFavorite(false);
        if (failedStatus === null) {
            setFavorites((ids) => (favorite ? ids.filter((other) => other !== id) : [...ids, id]));
            showToast("success", favorite ? "Removido dos favoritos" : "Salvo nos favoritos");
        } else if (failedStatus !== 401) {
            // no 401 a sessão já avisou que terminou
            showToast("error", "Não foi possível salvar");
        }
    }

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
                ) : !item ? (
                    error
                        ? <LoadError error={error} onRetry={retry} level={1} />
                        : <EstablishmentCardSkeletons count={1} label="Carregando estabelecimento" />
                ) : (
                    <>
                        <View style={styles.header}>
                            <View style={styles.icon}>
                                <Store size={32} color={colors.primary["DEFAULT"]} />
                            </View>
                            <View style={styles.main}>
                                <Txt variant="h1" level={1}>{item.displayName}</Txt>
                                <View style={styles.inline}>
                                    <Star size={16} color={colors.rating["DEFAULT"]} fill={colors.rating["DEFAULT"]} />
                                    <Txt variant="bodySm" color={subtle}>{item.rating === null ? "Novo" : `${formatRating(item.rating)} (${item.rating_count})`} · {item.category}</Txt>
                                </View>
                            </View>
                            <IconButton
                                icon={Heart}
                                color={colors.primary["DEFAULT"]}
                                filled={favorite}
                                label={favorite ? "Remover dos favoritos" : "Favoritar"}
                                onPress={toggleFavorite}
                            />
                        </View>
                        <View style={[styles.inline, styles.address]}>
                            <MapPin size={20} color={subtle} />
                            <Txt color={subtle} style={styles.main}>{formatAddress(item.address)}, {item.address.city}</Txt>
                        </View>
                        <Button variant="outline" label="Como chegar" icon={<Navigation size={20} color={colors.foreground["DEFAULT"]} />} onPress={openRoute} />
                        <View style={styles.divider} />
                        <Txt variant="h2" level={2}>Serviços</Txt>
                        {item.services.length === 0 && <Txt color={subtle}>Nenhum serviço disponível no momento.</Txt>}
                        {item.services.map((s) => {
                            const selected = s.id === service?.id;
                            return (
                                <View key={s.id} style={[styles.service, selected && styles.serviceSelected]}>
                                    <View style={styles.main}>
                                        <Txt variant="h3" level={3}>{s.name}</Txt>
                                        <Txt variant="bodySm" color={subtle}>{s.duration_minutes} min</Txt>
                                        <Txt variant="h3">{formatPrice(s.price)}</Txt>
                                    </View>
                                    {selected ? (
                                        <CircleCheck size={24} color={colors.primary["DEFAULT"]} accessibilityLabel="Selecionado" />
                                    ) : (
                                        <Button
                                            label="Agendar"
                                            accessibilityLabel={`Agendar ${s.name}`}
                                            onPress={() => router.push({ pathname: "/establishment/[id]", params: { id, service: s.id } })}
                                        />
                                    )}
                                </View>
                            );
                        })}
                    </>
                )}
            </MapLayout>
            <GuestDialog
                visible={askLogin}
                title="Entre para salvar favoritos"
                text="Seus favoritos ficam salvos na sua conta."
                returnTo={{ id, service: serviceId }}
                onClose={() => setAskLogin(false)}
            />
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
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    icon: {
        width: 64,
        height: 64,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    address: {
        gap: 8,
    },
    divider: {
        height: 1,
        marginVertical: 8,
        backgroundColor: colors.border["80"],
    },
    service: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.card,
    },
    // a borda de 2 tira 1 do espaço interno, para o conteúdo não andar
    serviceSelected: {
        padding: 14,
        borderWidth: 2,
        borderColor: colors.primary["DEFAULT"],
    },
});
