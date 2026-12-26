import { Schedule } from "@/types";
import { formatDay, formatTime, formatTimeRange } from "@/utils/format";

export const byStart = (a: Schedule, b: Schedule) =>
    a.day.localeCompare(b.day) || formatTime(a.start_time).localeCompare(formatTime(b.start_time));

/** O próximo que ainda não começou. */
export const nextSchedule = (schedules: Schedule[]) => schedules.filter((schedule) => schedule.cancelable).sort(byStart)[0];

/** Os últimos serviços feitos, cada um uma vez só, do mais recente ao mais antigo. */
export function recentServices(schedules: Schedule[], limit: number) {
    const seen = new Set<string>();
    return schedules
        .filter((schedule) => schedule.state === "done")
        .sort((a, b) => byStart(b, a))
        .filter(({ service }) => !seen.has(service.id) && seen.add(service.id))
        .slice(0, limit);
}

/** Para os diálogos: o que é, para quem, onde e quando. */
export const describeSchedule = (schedule: Schedule) =>
    `${schedule.service.name}${schedule.person_name ? ` para ${schedule.person_name}` : ""}, ${schedule.establishment.displayName}. ${formatDay(schedule.day)}, ${formatTimeRange(schedule)}.`;

/** Os números da Conta. `spent` é o que foi feito no mês de `today`. */
export function summarize(schedules: Schedule[], today: string) {
    const done = schedules.filter(({ state }) => state === "done");
    return {
        done: done.length,
        spent: done.filter(({ day }) => day.slice(0, 7) === today.slice(0, 7)).reduce((sum, { service }) => sum + service.price, 0),
        rated: done.filter(({ stars }) => stars !== null).length,
    };
}

const sample = (id: string, day: string, start_time: string, done: boolean) =>
    ({ id, day, start_time, state: done ? "done" : "pending", cancelable: !done, stars: null, service: { id: id[0], price: 10 } }) as Schedule;
const samples = [sample("a1", "2026-01-02", "9:00", true), sample("a2", "2026-01-03", "10:00", true), sample("b1", "2026-01-03", "9:00", true),
    sample("c1", "2026-02-01", "10:00", false), sample("c2", "2026-02-01", "9:00", false)];
console.assert(nextSchedule(samples)?.id === "c2" && nextSchedule([]) === undefined, "nextSchedule");
console.assert(recentServices(samples, 3).map(({ id }) => id).join() === "a2,b1", "recentServices");
console.assert(JSON.stringify(summarize(samples, "2026-01-31")) === '{"done":3,"spent":30,"rated":0}' && summarize(samples, "2026-02-01").spent === 0, "summarize");
