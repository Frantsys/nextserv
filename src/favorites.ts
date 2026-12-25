import { request } from "@/api";
import { useToken } from "@/session";
import { useQuery } from "@/useQuery";

const NONE: string[] = [];

/** Visitante não tem favoritos. */
export function useFavoriteIds() {
    const token = useToken();
    const { data = NONE, change } = useQuery(token, () => request<string[]>("/favorites"));
    return [data, change] as const;
}

export const setFavorite = (id: string, value: boolean) =>
    request(`/favorites/${encodeURIComponent(id)}`, { method: value ? "PUT" : "DELETE" });
