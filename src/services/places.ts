import { useQuery } from "@/hooks/useQuery";
import { request } from "@/services/api";
import { useToken } from "@/services/session";
import { CustomerSchedule, Place } from "@/types";

const PATH = "/my/establishments";

/** Os locais que a conta cadastrou, do mais novo ao mais antigo. */
export function usePlaces() {
    return useQuery(useToken(), () => request<Place[]>(PATH));
}

export function usePlace(id: string) {
    const token = useToken();
    return useQuery(token && `${id} ${token}`, () => request<Place>(`${PATH}/${encodeURIComponent(id)}`), id);
}

/** Quem agendou no local, de hoje em diante. */
export function useCustomerSchedules(id: string) {
    const token = useToken();
    return useQuery(token && `${id} ${token}`, () => request<CustomerSchedule[]>(`${PATH}/${encodeURIComponent(id)}/schedules`), id);
}

export const cancelCustomerSchedule = (placeId: string, id: string, reason: string) =>
    request(`${PATH}/${encodeURIComponent(placeId)}/schedules/${encodeURIComponent(id)}`, { method: "DELETE", body: { reason } });

/** Sem `id`, cadastra um local novo. */
export const savePlace = (body: Omit<Place, "id" | "slug">, id?: string) =>
    request<Place>(id ? `${PATH}/${encodeURIComponent(id)}` : PATH, { method: id ? "PUT" : "POST", body });
