import { MONTHS, WEEK_FULL } from "@/utils/dates";
import { Address, Schedule } from "@/types";

const METERS_PER_KM = 1000;

export const formatPrice = (price: number) => `R$ ${price.toFixed(2).replace(".", ",")}`;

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

console.assert(formatDay("2026-12-17") === "Quinta-feira, 17 de dezembro", "formatDay");
console.assert(formatDistance(1200) === "1,2 km" && formatDistance(14) === "14 m", "formatDistance");
console.assert(formatTimeRange({ start_time: "7:40", end_time: "8:40" }) === "07:40 às 08:40", "formatTimeRange");
