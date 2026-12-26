import { useState } from "react";
import { request, requestPage } from "@/services/api";
import { Coords } from "@/hooks/useLocation";
import { useToken } from "@/services/session";
import { Category, EstablishmentDetails, EstablishmentPreview, EstablishmentSearchResultDto, Review } from "@/types";
import { DEFAULT_CITY } from "@/utils/city";
import { useQuery } from "@/hooks/useQuery";

const PAGE_SIZE = 20;
const REVIEWS_PAGE_SIZE = 5;

/** Área do mapa: oeste, sul, leste, norte. */
export type Bbox = [number, number, number, number];

/** Sem valor, não filtra. */
export type Filters = {
    category?: string
    /** Verdadeiro ou ausente. */
    openNow?: boolean
    maxPrice?: number
    minRating?: number
}

const NO_FILTERS: Filters = {};

// o que as buscas já trouxeram de cada local: a página dele abre com isso, sem esperar a rede
const known = new Map<string, EstablishmentPreview>();

function remember<T extends EstablishmentPreview>(item: T) {
    known.set(item.id, { ...known.get(item.id), ...item });
    return item;
}

type Search = {
    query?: string
    /** null lista a partir do centro da cidade padrão, sem mostrar distância. */
    coords: Coords | null
    /** Só para quem entrou. */
    favorites?: boolean
    /** Só os locais dentro da área. */
    area?: Bbox | null
    filters?: Filters
    /** Da maior nota à menor, e não pela distância. */
    byRating?: boolean
}

/** A distância até o centro da cidade não é a distância até a pessoa. */
const withoutDistance = (item: EstablishmentSearchResultDto): EstablishmentSearchResultDto =>
    ({ ...item, proximity_meters: null, tags: item.tags.filter((tag) => tag !== "closer") });

/** Busca paginada. Com `ready` falso, espera (a localização, por exemplo). */
export function useEstablishments({ query = "", coords, favorites = false, area = null, filters = NO_FILTERS, byRating = false }: Search, ready = true) {
    // só na key: a lista atual fica na tela enquanto a nova posição refaz a busca
    const { lat, lng } = coords ?? DEFAULT_CITY;
    const position = `${lat} ${lng} ${coords !== null}`;
    // na key: se a sessão termina, a API recusa a busca e é preciso refazê-la sem o token
    const token = useToken();
    const scope = JSON.stringify([favorites && token, area, filters, byRating]);
    // o texto muda a cada letra: fica fora do scope, para a lista não piscar, mas volta à primeira página
    const listing = JSON.stringify([query, scope]);
    const [more, setMore] = useState({ listing, pages: 1 });
    const pages = more.listing === listing ? more.pages : 1;

    const { data, loading, error, ...rest } = useQuery(ready ? `${listing} ${pages} ${position} ${token}` : null, async () => {
        const results = await Promise.all(Array.from({ length: pages }, (_, page) =>
            requestPage<EstablishmentSearchResultDto>("/establishments", {
                query: query || undefined, lat, lng, favorites: favorites || undefined, bbox: area?.join(),
                ...filters, sort: byRating ? "rating" : undefined, page, size: PAGE_SIZE,
            })));
        const items = results.flatMap((page) => page.items);
        items.forEach(remember);
        return { query, items: coords ? items : items.map(withoutDistance), total: results[0].total };
    }, ready ? scope : null);

    const outdated = data !== undefined && data.query !== query;
    // a lista da busca anterior só serve enquanto a nova não responde, e se tiver o que mostrar
    const shown = outdated && (error || data.items.length === 0) ? undefined : data;

    return {
        ...rest,
        error,
        items: shown?.items,
        total: shown?.total ?? 0,
        /** `items` ainda é o resultado do texto anterior. */
        outdated: outdated && shown !== undefined,
        loading: loading || !ready,
        loadMore: () => setMore({ listing, pages: pages + 1 }),
    };
}

/** As categorias em uso, da que tem mais locais à que tem menos. */
export const useCategories = () => useQuery("categories", () => request<Category[]>("/establishments/categories"));

export function useEstablishment(id: string) {
    const query = useQuery(`${id} ${useToken()}`, async () => remember(await request<EstablishmentDetails>(`/establishments/${encodeURIComponent(id)}`)), id);
    const item: EstablishmentPreview | undefined = query.data ?? known.get(id);
    return { ...query, item };
}

/** As avaliações com comentário, da mais recente à mais antiga. */
export function useReviews(id: string) {
    const [more, setMore] = useState({ id, pages: 1 });
    const pages = more.id === id ? more.pages : 1;
    const { data, ...rest } = useQuery(`${id} ${pages}`, async () => {
        const results = await Promise.all(Array.from({ length: pages }, (_, page) =>
            requestPage<Review>(`/establishments/${encodeURIComponent(id)}/reviews`, { page, size: REVIEWS_PAGE_SIZE })));
        return { items: results.flatMap(({ items }) => items), total: results[0].total };
    }, id);
    return { ...rest, items: data?.items, total: data?.total ?? 0, loadMore: () => setMore({ id, pages: pages + 1 }) };
}
