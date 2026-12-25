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
    const scope = JSON.stringify([query, favorites && token, area]);
    const [more, setMore] = useState({ scope, pages: 1 });
    const pages = more.scope === scope ? more.pages : 1;

    const { data, loading, ...rest } = useQuery(ready ? `${scope} ${pages} ${position} ${token}` : null, async () => {
        const results = await Promise.all(Array.from({ length: pages }, (_, page) =>
            requestPage<EstablishmentSearchResultDto>("/establishments", {
                query: query || undefined, ...coords, favorites: favorites || undefined, bbox: area?.join(), page, size: PAGE_SIZE,
            })));
        return { items: results.flatMap(({ items }) => items), total: results[0].total };
    }, ready ? scope : null);

    return {
        ...rest,
        items: data?.items,
        total: data?.total ?? 0,
        loading: loading || !ready,
        loadMore: () => setMore({ scope, pages: pages + 1 }),
    };
}

export function useEstablishment(id: string) {
    return useQuery(`${id} ${useToken()}`, () => request<EstablishmentSearchResultDto>(`/establishments/${encodeURIComponent(id)}`), id);
}
