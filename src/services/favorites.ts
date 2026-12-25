import { request } from "@/services/api";
import { useToken } from "@/services/session";
import { useQuery } from "@/hooks/useQuery";

const NONE: string[] = [];

/** Visitante não tem favoritos. */
export function useFavoriteIds() {
    const token = useToken();
    const { data = NONE, change } = useQuery(token, () => request<string[]>("/favorites"));
    return [data, change] as const;
}

export const setFavorite = (id: string, value: boolean) =>
    request(`/favorites/${encodeURIComponent(id)}`, { method: value ? "PUT" : "DELETE" });
