import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Heart, MapPin, Navigation, Star, Store } from "lucide-react-native";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { IconButton } from "@/components/atoms/IconButton";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { ServiceItem } from "@/components/molecules/ServiceItem";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { ApiError } from "@/services/api";
import { setFavorite, useFavoriteIds } from "@/services/favorites";
import { useSignedIn } from "@/services/session";
import { colors } from "@/theme";
import { EstablishmentSearchResultDto } from "@/types";
import { formatAddress, formatRating } from "@/utils/format";
import { showToast } from "@/utils/toast";

const subtle = colors.subtle_foreground["DEFAULT"];

type EstablishmentInfoProps = {
    item: EstablishmentSearchResultDto
    /** Vem da página, que já busca os favoritos junto com o local. */
    favoriteIds: ReturnType<typeof useFavoriteIds>
    /** Serviço que está sendo agendado. */
    serviceId?: string
}

/** Dados do local, favoritar, rota e serviços. */
export function EstablishmentInfo({ item, favoriteIds: [favorites, setFavorites], serviceId }: EstablishmentInfoProps) {
    const router = useRouter();
    const signedIn = useSignedIn();
    const { id } = item;
    const [askLogin, setAskLogin] = useState(false);
    const [savingFavorite, setSavingFavorite] = useState(false);
    const favorite = favorites.includes(id);

    // abre o aplicativo de mapas, se houver, ou o navegador
    const openRoute = () => Linking.openURL(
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
        <>
            <View style={styles.header}>
                <IconTile icon={Store} size="large" />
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
            <View style={styles.divider}><Divider /></View>
            <Txt variant="h2" level={2}>Serviços</Txt>
            {item.services.length === 0 && <Txt color={subtle}>Nenhum serviço disponível no momento.</Txt>}
            {item.services.map((service) => (
                <ServiceItem
                    key={service.id}
                    service={service}
                    selected={service.id === serviceId}
                    onBook={() => router.push({ pathname: "/establishment/[id]", params: { id, service: service.id } })}
                />
            ))}
            <GuestDialog
                visible={askLogin}
                title="Entre para salvar favoritos"
                text="Seus favoritos ficam salvos na sua conta."
                returnTo={{ id, service: serviceId }}
                onClose={() => setAskLogin(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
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
        marginVertical: 8,
    },
});
