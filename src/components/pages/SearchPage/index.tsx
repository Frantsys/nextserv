import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Clock, Heart, Landmark, LucideIcon, SearchX, SlidersHorizontal, Star, Store, X } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { Txt } from "@/components/atoms/Txt";
import { EmptyState } from "@/components/molecules/EmptyState";
import { FilterDialog } from "@/components/molecules/FilterDialog";
import { SearchControls } from "@/components/molecules/SearchControls";
import { EstablishmentList } from "@/components/organisms/EstablishmentList";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { PublicPlaceList } from "@/components/organisms/PublicPlaceList";
import { pinOf, publicPinsOf } from "@/components/organisms/Map/shared";
import { MapLayout } from "@/components/templates/MapLayout";
import { Bbox, Filters, useCategories, useEstablishments } from "@/services/establishments";
import { useLocation } from "@/hooks/useLocation";
import { usePublicPlaces } from "@/services/publicServices";
import { useSignedIn } from "@/services/session";
import { colors } from "@/theme";
import { PublicPlaceType } from "@/types";
import { searchPlaces } from "@/utils/publicPlace";
import { showToast } from "@/utils/toast";

const DEBOUNCE_MS = 300;

export function SearchPage() {
    const router = useRouter();
    const signedIn = useSignedIn();
    const [isPublic, setIsPublic] = useState(false);
    const [placeType, setPlaceType] = useState<PublicPlaceType>();
    const [text, setText] = useState("");
    const [query, setQuery] = useState("");
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [favoritesChip, setFavoritesChip] = useState(false);
    const [askLogin, setAskLogin] = useState(false);
    const [filters, setFilters] = useState<Filters>({});
    const [byRating, setByRating] = useState(false);
    const [choosing, setChoosing] = useState(false);
    const categories = useCategories();
    const { granted, coords, request } = useLocation();
    // área que a pessoa escolheu no mapa, e a que ela está vendo desde que o moveu
    const [area, setArea] = useState<Bbox | null>(null);
    const [seen, setSeen] = useState<Bbox | null>(null);
    const [frames, setFrames] = useState(0);

    const onlyFavorites = signedIn && favoritesChip;
    // não espera o GPS: a lista aparece sem distância e se atualiza quando a posição chega
    const search =
        useEstablishments({ query, coords, favorites: onlyFavorites, area, filters, byRating }, granted !== null && !isPublic);
    const { items, total, outdated, error } = search;
    const publicPlaces = usePublicPlaces(isPublic);
    const publicResults = searchPlaces(publicPlaces.data ?? [], { text, type: placeType, coords });
    const emptyArea = !!area && !error && items?.length === 0;
    const filterCount = Object.values(filters).filter((value) => value !== undefined).length;

    // o atalho do Início que trouxe a pessoa; "at" muda a cada toque
    const shortcut = useLocalSearchParams<{ query?: string; category?: string; favorites?: string; sort?: string; kind?: string; at?: string }>();
    const [applied, setApplied] = useState<string>();
    if (shortcut.at !== applied) {
        setApplied(shortcut.at);
        setIsPublic(shortcut.kind === "public");
        setPlaceType(undefined);
        setText(shortcut.query ?? "");
        setQuery(shortcut.query ?? "");
        setFilters(shortcut.category ? { category: shortcut.category } : {});
        setFavoritesChip(shortcut.favorites === "true");
        setByRating(shortcut.sort === "rating");
        setArea(null);
        setSeen(null);
    }

    useEffect(() => {
        const timer = setTimeout(() => setQuery(text.trim()), DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [text]);

    function searchEverywhere() {
        setArea(null);
        setSeen(null);
        setFrames((count) => count + 1);
    }

    function choose(nextPublic: boolean) {
        if (nextPublic === isPublic) return;
        setIsPublic(nextPublic);
        setHoveredId(null);
        searchEverywhere();
    }

    async function locate() {
        if (!(await request())) return;
        searchEverywhere();
        showToast("info", "Mostrando a distância de cada local até você.");
    }

    return (
        <>
            <MapLayout
                pins={isPublic
                    ? publicPinsOf(publicResults.map(({ place }) => place), hoveredId)
                    : (items ?? []).map((item) => pinOf(item, item.id === hoveredId))}
                you={coords}
                // com uma área escolhida, o mapa fica onde a pessoa o pôs; buscando, espera os resultados; sem nenhum, não sai do lugar
                fit={isPublic ? publicResults.length > 0 : !area && !!items?.length && !outdated}
                frameKey={frames}
                onPinPress={(id) => router.push({ pathname: isPublic ? "/public/[id]" : "/establishment/[id]", params: { id } })}
                onMove={setSeen}
                mapAction={!isPublic && seen && (
                    <Button variant="outline" label="Buscar nesta área" onPress={() => {
                        setArea(seen);
                        setSeen(null);
                    }} />
                )}
                mapHeight={260}
                hasTabBar
                controls={<SearchControls value={text} onChange={setText} onLocate={locate} />}
            >
                <View role="group" aria-label="O que explorar" style={styles.chips}>
                    <FilterChip icon={Store} label="Negócios" selected={!isPublic} onPress={() => choose(false)} />
                    <FilterChip icon={Landmark} label="Serviços públicos" selected={isPublic} onPress={() => choose(true)} />
                </View>
                {isPublic ? (
                    <PublicPlaceList
                        search={publicPlaces}
                        results={publicResults}
                        text={text}
                        type={placeType}
                        onType={setPlaceType}
                        onClear={() => {
                            setText("");
                            setPlaceType(undefined);
                        }}
                        onHover={setHoveredId}
                    />
                ) : (
                    <>
                        <View accessibilityLiveRegion="polite" style={outdated && styles.outdated}>
                            {total > 0 && (
                                <Txt variant="h1" level={1}>{total} {total === 1 ? "resultado" : "resultados"}</Txt>
                            )}
                        </View>
                        <View style={styles.chips}>
                            <FilterChip
                                icon={SlidersHorizontal}
                                label={filterCount > 0 ? `Filtros (${filterCount})` : "Filtros"}
                                accessibilityLabel={filterCount > 0 ? `Filtros, ${filterCount} em uso` : "Filtros"}
                                onPress={() => setChoosing(true)}
                            />
                            <FilterChip
                                icon={Clock}
                                label="Aberto agora"
                                selected={!!filters.openNow}
                                onPress={() => setFilters({ ...filters, openNow: filters.openNow ? undefined : true })}
                            />
                            <FilterChip
                                icon={Heart}
                                label="Favoritos"
                                accessibilityLabel="Mostrar só favoritos"
                                selected={onlyFavorites}
                                onPress={() => (signedIn ? setFavoritesChip(!favoritesChip) : setAskLogin(true))}
                            />
                            {/* o que veio de um atalho fica à vista, para poder ser desfeito */}
                            {filters.category && (
                                <FilterChip
                                    icon={X}
                                    label={filters.category}
                                    accessibilityLabel={`Remover o filtro ${filters.category}`}
                                    selected
                                    onPress={() => setFilters({ ...filters, category: undefined })}
                                />
                            )}
                            {byRating && (
                                <FilterChip icon={Star} label="Maior nota" accessibilityLabel="Ordenar pela maior nota" selected onPress={() => setByRating(false)} />
                            )}
                        </View>
                        {area && !emptyArea && <Button variant="text" label="Buscar em todo lugar" onPress={searchEverywhere} />}
                        <EstablishmentList
                            search={search}
                            onHover={setHoveredId}
                            level={1}
                            empty={filterCount > 0 ? (
                                <EmptyState
                                    icon={SearchX}
                                    level={1}
                                    title="Nenhum local com esses filtros"
                                    text="Tire um filtro para ver mais opções."
                                    action={{ label: "Limpar filtros", onPress: () => setFilters({}) }}
                                />
                            ) : area ? (
                                <EmptyState
                                    icon={SearchX}
                                    level={1}
                                    title={onlyFavorites ? "Nenhum favorito nesta área" : "Nenhum local nesta área"}
                                    text={query ? `Não achamos nada para "${query}" nesta parte do mapa.` : "Mova o mapa ou busque em todo lugar."}
                                    action={{ label: "Buscar em todo lugar", onPress: searchEverywhere }}
                                />
                            ) : query && onlyFavorites ? (
                                <EmptyState
                                    icon={Heart}
                                    level={1}
                                    title="Nenhum favorito encontrado"
                                    text={`Não achamos nada para "${query}" nos seus favoritos.`}
                                    action={{ label: "Buscar em todos os locais", onPress: () => setFavoritesChip(false) }}
                                />
                            ) : query ? (
                                <EmptyState
                                    icon={SearchX}
                                    level={1}
                                    title="Nenhum local encontrado"
                                    text={`Não achamos nada para "${query}". Tente outro serviço ou local.`}
                                    action={{ label: "Limpar busca", onPress: () => setText("") }}
                                />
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
                            )}
                        />
                    </>
                )}
            </MapLayout>
            <FilterDialog
                visible={choosing}
                filters={filters}
                categories={categories.data ?? []}
                onApply={(chosen) => {
                    setFilters(chosen);
                    setChoosing(false);
                }}
                onClose={() => setChoosing(false)}
            />
            <GuestDialog
                visible={askLogin}
                title="Entre para ver seus favoritos"
                text="Seus favoritos ficam salvos na sua conta."
                returnTo={{ next: "search" }}
                onClose={() => setAskLogin(false)}
            />
        </>
    );
}

type FilterChipProps = { icon: LucideIcon; label: string; accessibilityLabel?: string; selected?: boolean; onPress: () => void };

function FilterChip({ icon: Icon, label, accessibilityLabel = label, selected = false, onPress }: FilterChipProps) {
    const color = selected ? colors.white["DEFAULT"] : colors.foreground["DEFAULT"];
    return (
        <Chip selected={selected} onPress={onPress} accessibilityLabel={accessibilityLabel} style={styles.chip}>
            <Icon size={20} color={color} />
            <Txt variant="label" color={color}>{label}</Txt>
        </Chip>
    );
}

const styles = StyleSheet.create({
    outdated: {
        opacity: 0.6,
    },
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    chip: {
        height: 44,
        flexDirection: "row",
        gap: 8,
        paddingHorizontal: 16,
        borderRadius: 32,
    },
});
