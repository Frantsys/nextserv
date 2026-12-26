import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Clock, Heart, MapPin, Navigation, Phone, Star } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { IconButton } from "@/components/atoms/IconButton";
import { IconTile } from "@/components/atoms/IconTile";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { ServiceItem, ServiceItemSkeleton } from "@/components/molecules/ServiceItem";
import { WeekHours } from "@/components/molecules/WeekHours";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { Reviews } from "@/components/organisms/Reviews";
import { ApiError } from "@/services/api";
import { setFavorite, useFavoriteIds } from "@/services/favorites";
import { useSignedIn } from "@/services/session";
import { colors, typography } from "@/theme";
import { EstablishmentPreview } from "@/types";
import { categoryIcon } from "@/utils/category";
import { formatAddress, formatPhone, formatRating } from "@/utils/format";
import { openPhone, openRoute } from "@/utils/route";
import { useDesktop } from "@/hooks/useDesktop";
import { showToast } from "@/utils/toast";

const subtle = colors.subtle_foreground["DEFAULT"];

type EstablishmentInfoProps = {
    /** Sem os detalhes, mostra o que já se sabe e o carregamento do resto. */
    item: EstablishmentPreview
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
    // o que a pessoa acabou de tocar, enquanto a API não responde
    const [saving, setSaving] = useState<boolean | null>(null);
    const favorite = saving ?? favorites.includes(id);

    async function toggleFavorite() {
        if (!signedIn) return setAskLogin(true);
        if (saving !== null) return;
        const next = !favorite;
        let failedStatus: number | null = null;
        setSaving(next);
        try {
            await setFavorite(id, next);
        } catch (failure) {
            failedStatus = (failure as ApiError).status;
        }
        setSaving(null);
        if (failedStatus === null) {
            setFavorites((ids) => (next ? [...ids, id] : ids.filter((other) => other !== id)));
            showToast("success", next ? "Salvo nos favoritos" : "Removido dos favoritos");
        } else if (failedStatus !== 401) {
            // no 401 a sessão já avisou que terminou
            showToast("error", "Não foi possível salvar");
        }
    }

    return (
        <>
            <View style={styles.header}>
                <IconTile icon={categoryIcon(item.category)} size="large" />
                <View style={styles.main}>
                    <Txt variant="h1" level={1} focusOnMount={!serviceId}>{item.displayName}</Txt>
                    <View style={styles.inline}>
                        {item.rating !== null && <Star size={16} color={colors.rating["DEFAULT"]} fill={colors.rating["DEFAULT"]} />}
                        <Txt variant="bodySm" color={subtle} style={styles.shrink}>{item.rating === null ? "Novo" : `${formatRating(item.rating)} (${item.rating_count})`} · {item.category}</Txt>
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
            <View style={styles.inline}>
                <Clock size={20} color={subtle} />
                {item.open_now === undefined ? <Skeleton width={96} height={14} /> : <Txt variant="label" color={item.open_now ? colors.secondary_text["DEFAULT"] : subtle}>{item.open_now ? "Aberto agora" : "Fechado agora"}</Txt>}
            </View>
            {item.description && <Txt>{item.description}</Txt>}
            <View style={styles.actions}>
                <Button variant="outline" label="Como chegar" icon={<Navigation size={20} color={colors.foreground["DEFAULT"]} />} onPress={() => openRoute(`${item.latitude},${item.longitude}`)} style={styles.action} />
                {item.phone && (
                    <Button
                        variant="outline"
                        label={formatPhone(item.phone)}
                        accessibilityLabel={`Ligar para ${formatPhone(item.phone)}`}
                        icon={<Phone size={20} color={colors.foreground["DEFAULT"]} />}
                        onPress={() => openPhone(item.phone!)}
                        style={styles.action}
                    />
                )}
            </View>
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
            <View style={styles.divider}><Divider /></View>
            <Txt variant="h2" level={2}>Horário de funcionamento</Txt>
            {item.opening_hours ? <WeekHours hours={item.opening_hours} /> : <Skeleton width="100%" height={216} radius={12} />}
            <View style={styles.divider}><Divider /></View>
            <Txt variant="h2" level={2}>Avaliações</Txt>
            <Reviews establishmentId={id} />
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

/** Os mesmos blocos do conteúdo, para nada saltar quando ele chega. */
export function EstablishmentInfoSkeleton() {
    const { h1, bodySm } = useDesktop() ? typography.desktop : typography.mobile;
    return (
        <>
            <View style={styles.header} accessible accessibilityLabel="Carregando estabelecimento" role="status">
                <Skeleton width={64} height={64} radius={16} />
                <View style={styles.main}>
                    <View style={[styles.line, { height: h1.lineHeight }]}><Skeleton width="80%" height={h1.fontSize} /></View>
                    <View style={[styles.line, { height: bodySm.lineHeight }]}><Skeleton width="50%" height={bodySm.fontSize} /></View>
                </View>
                <Skeleton width={44} height={44} radius={24} />
            </View>
            <View style={[styles.inline, styles.address, styles.addressLine]}>
                <Skeleton width={20} height={20} radius={12} />
                <Skeleton width="70%" height={16} />
            </View>
            <Skeleton width="100%" height={48} radius={32} />
            <View style={styles.divider}><Divider /></View>
            <Txt variant="h2" level={2}>Serviços</Txt>
            {Array.from({ length: 3 }, (_, i) => <ServiceItemSkeleton key={i} />)}
        </>
    );
}

const styles = StyleSheet.create({
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    action: {
        flexGrow: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    shrink: {
        flexShrink: 1,
    },
    line: {
        justifyContent: "center",
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    address: {
        gap: 8,
    },
    addressLine: {
        height: typography.mobile.body.lineHeight,
    },
    divider: {
        marginVertical: 8,
    },
});
