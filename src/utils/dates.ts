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
