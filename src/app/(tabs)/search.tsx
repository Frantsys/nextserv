import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Heart, LocateFixed, Search, SearchX, Store } from "lucide-react-native";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EstablishmentCard, EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { InputGroup } from "@/components/molecules/InputGroup";
import { LoadError } from "@/components/molecules/LoadError";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { pinOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { Bbox, useEstablishments } from "@/establishments";
import { useFavoriteIds } from "@/favorites";
import { useLocation } from "@/location";
import { useSignedIn } from "@/session";
import { colors } from "@/theme";
import { showToast } from "@/toast";
import { useDesktop } from "@/useDesktop";

const DEBOUNCE_MS = 300;

export default function SearchScreen() {
    const router = useRouter();
    const desktop = useDesktop();
    const signedIn = useSignedIn();
    const [text, setText] = useState("");
    const [query, setQuery] = useState("");
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [favoritesChip, setFavoritesChip] = useState(false);
    const [askLogin, setAskLogin] = useState(false);
    const [favorites] = useFavoriteIds();
    const { granted, coords, request } = useLocation();
    // área que a pessoa escolheu no mapa, e a que ela está vendo desde que o moveu
    const [area, setArea] = useState<Bbox | null>(null);
    const [seen, setSeen] = useState<Bbox | null>(null);
    const [frames, setFrames] = useState(0);

    const onlyFavorites = signedIn && favoritesChip;
    // não espera o GPS: a lista aparece sem distância e se atualiza quando a posição chega
    const { items, total, loading, error, loadMore, retry } =
        useEstablishments({ query, coords, favorites: onlyFavorites, area }, granted !== null);
    const empty = items?.length === 0 && !error;
    const chipColor = onlyFavorites ? colors.white["DEFAULT"] : colors.foreground["DEFAULT"];

    useEffect(() => {
        const timer = setTimeout(() => setQuery(text.trim()), DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [text]);

    function searchEverywhere() {
        setArea(null);
        setSeen(null);
        setFrames((count) => count + 1);
    }

    async function locate() {
        if (!(await request())) return;
        searchEverywhere();
        showToast("info", "Mostrando a distância de cada local até você.");
    }

    return (
        <>
            <MapLayout
                pins={(items ?? []).map((item) => pinOf(item, item.id === hoveredId))}
                you={coords}
                // com uma área escolhida, o mapa fica onde a pessoa o pôs; buscando, espera os resultados
                fit={!area && !!items}
                frameKey={frames}
                onPinPress={(id) => router.push({ pathname: "/establishment/[id]", params: { id } })}
                onMove={setSeen}
                mapAction={seen && (
                    <Button variant="outline" label="Buscar nesta área" onPress={() => {
                        setArea(seen);
                        setSeen(null);
                    }} />
                )}
                mapHeight={260}
                hasTabBar
                controls={
                    <View style={styles.controls}>
                        <View style={styles.search}>
                            <InputGroup
                                label="Pesquisar serviço ou local"
                                hideLabel
                                icon={Search}
                                placeholder="Pesquisar serviço ou local"
                                value={text}
                                onChangeText={setText}
                                onClear={() => setText("")}
                                clearLabel="Limpar busca"
                                returnKeyType="search"
                                floating={!desktop}
                            />
                        </View>
                        <IconButton
                            variant="floating"
                            icon={LocateFixed}
                            color={colors.primary["DEFAULT"]}
                            label="Usar minha localização"
                            onPress={locate}
                        />
                    </View>
                }
            >
                <View style={styles.titleRow}>
                    <View accessibilityLiveRegion="polite" style={styles.title}>
                        {total > 0 && (
                            <Txt variant="h1" level={1}>{total} {total === 1 ? "resultado" : "resultados"}</Txt>
                        )}
                    </View>
                    <Chip
                        selected={onlyFavorites}
                        onPress={() => (signedIn ? setFavoritesChip(!favoritesChip) : setAskLogin(true))}
                        accessibilityLabel="Mostrar só favoritos"
                        style={styles.chip}
                    >
                        <Heart size={20} color={chipColor} fill={onlyFavorites ? chipColor : "none"} />
                        <Txt variant="label" color={chipColor}>Favoritos</Txt>
                    </Chip>
                </View>
                {area && <Button variant="text" label="Buscar em todo lugar" onPress={searchEverywhere} />}
                {!items && !error && <EstablishmentCardSkeletons count={4} label="Carregando locais" />}
                {empty && (query ? (
                    <EmptyState
                        icon={SearchX}
                        level={1}
                        title="Nenhum local encontrado"
                        text={`Não achamos nada para "${query}". Tente outro serviço ou local.`}
                        action={{ label: "Limpar busca", onPress: () => setText("") }}
                    />
                ) : area ? (
                    <EmptyState icon={SearchX} level={1} title="Nenhum local nesta área" text="Mova o mapa ou busque em todo lugar." />
                ) : onlyFavorites ? (
                    <EmptyState
                        icon={Heart}
                        level={1}
                        title="Você ainda não tem favoritos"
                        text="Toque no coração de um local para salvar aqui."
                        action={{ label: "Ver todos os locais", onPress: () => setFavoritesChip(false) }}
                    />
                ) : (
                    <EmptyState icon={Store} level={1} title="Nenhum local por aqui ainda" />
                ))}
                {items?.map((item) => (
                    <EstablishmentCard key={item.id} item={item} favorite={favorites.includes(item.id)}
                        onHoverChange={(hovered) => setHoveredId(hovered ? item.id : null)}
                    />
                ))}
                {error && <LoadError error={error} onRetry={retry} compact={!!items?.length} level={1} />}
                {items && !error && items.length < total && (
                    <Button variant="outline" label="Mostrar mais" disabled={loading} onPress={loadMore} />
                )}
            </MapLayout>
            <GuestDialog
                visible={askLogin}
                title="Entre para salvar favoritos"
                text="Seus favoritos ficam salvos na sua conta."
                returnTo={{ next: "search" }}
                onClose={() => setAskLogin(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    controls: {
        flexDirection: "row",
        gap: 8,
    },
    search: {
        flex: 1,
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    title: {
        flex: 1,
    },
    chip: {
        height: 44,
        flexDirection: "row",
        gap: 8,
        paddingHorizontal: 16,
        borderRadius: 32,
    },
});
