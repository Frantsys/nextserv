import { useState } from "react";
import { request, requestPage } from "@/services/api";
import { Coords } from "@/hooks/useLocation";
import { useToken } from "@/services/session";
import { EstablishmentSearchResultDto } from "@/types";
import { useQuery } from "@/hooks/useQuery";

const PAGE_SIZE = 20;

/** Área do mapa: oeste, sul, leste, norte. */
export type Bbox = [number, number, number, number];

type Search = {
    query?: string
    /** null busca sem distância, em ordem alfabética. */
    coords: Coords | null
    /** Só para quem entrou. */
    favorites?: boolean
    /** Só os locais dentro da área. */
    area?: Bbox | null
}

/** Busca paginada. Com `ready` falso, espera (a localização, por exemplo). */
export function useEstablishments({ query = "", coords, favorites = false, area = null }: Search, ready = true) {
    // só na key: a lista atual fica na tela enquanto a nova posição refaz a busca
    const position = coords && `${coords.lat} ${coords.lng}`;
    // na key: se a sessão termina, a API recusa a busca e é preciso refazê-la sem o token
    const token = useToken();
    const scope = JSON.stringify([favorites && token, area]);
    // o texto muda a cada letra: fica fora do scope, para a lista não piscar, mas volta à primeira página
    const listing = JSON.stringify([query, scope]);
    const [more, setMore] = useState({ listing, pages: 1 });
    const pages = more.listing === listing ? more.pages : 1;

    const { data, loading, error, ...rest } = useQuery(ready ? `${listing} ${pages} ${position} ${token}` : null, async () => {
        const results = await Promise.all(Array.from({ length: pages }, (_, page) =>
            requestPage<EstablishmentSearchResultDto>("/establishments", {
                query: query || undefined, ...coords, favorites: favorites || undefined, bbox: area?.join(), page, size: PAGE_SIZE,
            })));
        return { query, items: results.flatMap(({ items }) => items), total: results[0].total };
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

export function useEstablishment(id: string) {
    return useQuery(`${id} ${useToken()}`, () => request<EstablishmentSearchResultDto>(`/establishments/${encodeURIComponent(id)}`), id);
}
