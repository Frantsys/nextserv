import { useQuery } from "@/hooks/useQuery";
import { request } from "@/services/api";
import { PublicGuide, PublicPlace } from "@/types";

// a última resposta: a tela seguinte abre com ela e confirma em segundo plano
let known: PublicPlace[] | undefined;

/** Todos os órgãos: são poucos, e a tela filtra sem esperar a rede. */
export function usePublicPlaces(ready = true) {
    const { data = known, ...rest } = useQuery(ready ? "public-places" : null, async () => (known = await request<PublicPlace[]>("/public-places")));
    return { ...rest, data };
}

export const usePublicGuides = () => useQuery("public-guides", () => request<PublicGuide[]>("/public-guides"));
