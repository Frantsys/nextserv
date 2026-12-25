import { request } from "@/api";
import { useToken } from "@/session";
import { Schedule } from "@/types";
import { useQuery } from "@/useQuery";

const MINUTES_PER_HOUR = 60;

export const WEEK_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const WEEK_FULL = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
export const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export const pad = (n: number) => String(n).padStart(2, "0");

export const toDay = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function toMinutes(time: string) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * MINUTES_PER_HOUR + minutes;
}

// shortcut: não passa da meia-noite, ok enquanto os horários do app terminam no mesmo dia
export function addMinutes(time: string, minutes: number) {
    const total = toMinutes(time) + minutes;
    return `${pad(Math.floor(total / MINUTES_PER_HOUR))}:${pad(total % MINUTES_PER_HOUR)}`;
}

console.assert(addMinutes("14:00", 40) === "14:40", "addMinutes 14:00+40");
console.assert(addMinutes("8:30", 90) === "10:00", "addMinutes 8:30+90");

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
