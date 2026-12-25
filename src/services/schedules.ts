import { request } from "@/services/api";
import { useToken } from "@/services/session";
import { Schedule } from "@/types";
import { useQuery } from "@/hooks/useQuery";

/** Visitante não tem agendamentos. */
export function useSchedules() {
    return useQuery(useToken(), () => request<Schedule[]>("/schedules"));
}

/** Sem `times`, o local não abre no dia. `available` falso: ocupado no local ou na agenda de quem entrou. */
type DayAvailability = { day: string; times: { start_time: string; available: boolean }[] };

/** Os próximos 7 dias com os horários do serviço. */
export function useAvailability(establishmentId: string, serviceId: string) {
    return useQuery(JSON.stringify([serviceId, useToken()]), async () => {
        const days = await request<DayAvailability[]>(`/establishments/${encodeURIComponent(establishmentId)}/availability`, { query: { serviceId } });
        // a API manda "8:00"
        return days.map(({ day, times }) => ({ day, times: times.map((time) => ({ ...time, start_time: time.start_time.padStart(5, "0") })) }));
    });
}

export const createSchedule = (body: { serviceId: string; day: string; start_time: string }) =>
    request<Schedule>("/schedules", { method: "POST", body });

export const cancelSchedule = (id: string) => request(`/schedules/${encodeURIComponent(id)}`, { method: "DELETE" });

export const rateSchedule = (id: string, stars: number) =>
    request(`/schedules/${encodeURIComponent(id)}/rating`, { method: "PUT", body: { stars } });
