import { request } from "@/services/api";
import { useToken } from "@/services/session";
import { Schedule } from "@/types";
import { useQuery } from "@/hooks/useQuery";

/** Inclui os que o local cancelou, para a pessoa ver o motivo e, com `all`, também os que ela cancelou. Visitante não tem agendamentos. */
export function useSchedules(all = false) {
    return useQuery(useToken(), async () => {
        const schedules = await request<Schedule[]>("/schedules", { query: { canceled: true } });
        return schedules.filter(({ canceled_by }) => all || canceled_by !== "customer");
    });
}

/** Sem `times`, o local não abre no dia. `available` falso: ocupado no local ou na agenda de quem entrou. */
type DayAvailability = { day: string; times: { start_time: string; available: boolean }[] };

/** Os próximos 7 dias com os horários do serviço, para a pessoa da família ou para quem entrou, ou, com `moving`, os horários para onde ele pode ir. */
export function useAvailability(establishmentId: string, serviceId: string, personId?: string, moving?: Schedule) {
    return useQuery(JSON.stringify([serviceId, personId, moving?.id, useToken()]), async () => {
        const days = await (moving
            ? request<DayAvailability[]>(`/schedules/${encodeURIComponent(moving.id)}/availability`)
            : request<DayAvailability[]>(`/establishments/${encodeURIComponent(establishmentId)}/availability`, { query: { serviceId, personId } }));
        // o horário atual não é uma mudança
        const current = ({ day, start }: { day: string; start: string }) => day === moving?.day && start === moving.start_time;
        // a API manda "8:00"
        return days.map(({ day, times }) => ({ day, times: times.map(({ start_time, available }) =>
            ({ start_time: start_time.padStart(5, "0"), available: available && !current({ day, start: start_time }) })) }));
    });
}

export const createSchedule = (body: { serviceId: string; day: string; start_time: string; personId?: string }) =>
    request<Schedule>("/schedules", { method: "POST", body });

export const moveSchedule = (id: string, body: { day: string; start_time: string }) =>
    request<Schedule>(`/schedules/${encodeURIComponent(id)}/time`, { method: "PUT", body });

export const cancelSchedule = (id: string) => request(`/schedules/${encodeURIComponent(id)}`, { method: "DELETE" });

export const rateSchedule = (id: string, stars: number, comment: string) =>
    request(`/schedules/${encodeURIComponent(id)}/rating`, { method: "PUT", body: { stars, comment } });
