import { MONTHS, WEEK_FULL, WEEK_SHORT } from "@/utils/dates";
import { Address, Schedule } from "@/types";

const METERS_PER_KM = 1000;
const MINUTES_PER_HOUR = 60;

/** O espaço depois de "R$" não quebra a linha. */
export const formatPrice = (price: number) =>
    `R$\u00A0${price.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+,)/g, ".")}`;

/** 90 vira "1 h 30 min". */
export function formatDuration(minutes: number) {
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    const rest = minutes % MINUTES_PER_HOUR;
    return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(" ");
}

export const formatRating = (rating: number) => rating.toFixed(1).replace(".", ",");

export function formatDistance(meters: number) {
    return meters < METERS_PER_KM ? `${meters} m` : `${formatRating(meters / METERS_PER_KM)} km`;
}

export const formatAddress = ({ street, number, district }: Address) => `${street}, ${number || "s/n"} - ${district}`;

export const formatTime = (time: string) => time.padStart(5, "0");

export const formatTimeRange = ({ start_time, end_time }: Pick<Schedule, "start_time" | "end_time">) =>
    `${formatTime(start_time)} às ${formatTime(end_time)}`;

/** "2026-12-17" vira "Quinta-feira, 17 de dezembro". */
export function formatDay(day: string) {
    const [year, month, date] = day.split("-").map(Number);
    return `${WEEK_FULL[new Date(year, month - 1, date).getDay()]}, ${date} de ${MONTHS[month - 1].toLowerCase()}`;
}

/** "2026-12-17" vira "Qui, 17 de dez". */
export function formatDayShort(day: string) {
    const [year, month, date] = day.split("-").map(Number);
    return `${WEEK_SHORT[new Date(year, month - 1, date).getDay()]}, ${date} de ${MONTHS[month - 1].slice(0, 3).toLowerCase()}`;
}

/** "2026-12-17" vira "17/12/2026". */
export const formatDate = (day: string) => day.split("-").reverse().join("/");

/** "83999990000" vira "(83) 99999-0000", também enquanto a pessoa digita. */
export function formatPhone(text: string) {
    const digits = text.replace(/\D/g, "").slice(0, 11);
    if (digits.startsWith("0800")) return digits.replace(/^(\d{4})(\d{3})(\d)/, "$1 $2 $3");
    return digits.replace(/^(\d{2})(\d)/, "($1) $2").replace(digits.length > 10 ? /(\d{5})(\d{1,4})$/ : /( \d{4})(\d{1,4})$/, "$1-$2");
}

/** Telefone de órgão público: os curtos, como "135", ficam como são. */
export const formatServicePhone = (phone: string) => (phone.length < 10 ? phone : formatPhone(phone));

console.assert(["135", "8334215418"].map(formatServicePhone).join("|") === "135|(83) 3421-5418", "formatServicePhone");
console.assert(["83", "839", "8334210000", "83999990000", "08001234567"].map(formatPhone).join("|") === "83|(83) 9|(83) 3421-0000|(83) 99999-0000|0800 123 4567", "formatPhone");
console.assert(formatPrice(40) === "R$\u00A040,00" && formatPrice(1234.5) === "R$\u00A01.234,50" && formatPrice(1234567) === "R$\u00A01.234.567,00", "formatPrice");
console.assert([40, 60, 90].map(formatDuration).join() === "40 min,1 h,1 h 30 min", "formatDuration");
console.assert(formatDayShort("2026-12-17") === "Qui, 17 de dez", "formatDayShort");
console.assert(formatDay("2026-12-17") === "Quinta-feira, 17 de dezembro", "formatDay");
console.assert(formatDistance(1200) === "1,2 km" && formatDistance(14) === "14 m", "formatDistance");
console.assert(formatTimeRange({ start_time: "7:40", end_time: "8:40" }) === "07:40 às 08:40", "formatTimeRange");
