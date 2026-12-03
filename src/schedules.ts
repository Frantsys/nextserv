import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { SCHEDULES } from "@/mocks";
import { Schedule } from "@/types";

const KEY = "schedules";
const MINUTES_PER_HOUR = 60;

type TimeSlot = Pick<Schedule, "day" | "start_time" | "end_time">;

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
    return `${Math.floor(total / MINUTES_PER_HOUR)}:${pad(total % MINUTES_PER_HOUR)}`;
}

export function overlaps(a: TimeSlot, b: TimeSlot) {
    return a.day === b.day
        && toMinutes(a.start_time) < toMinutes(b.end_time)
        && toMinutes(b.start_time) < toMinutes(a.end_time);
}

console.assert(addMinutes("14:00", 40) === "14:40", "addMinutes 14:00+40");
console.assert(addMinutes("8:30", 90) === "10:00", "addMinutes 8:30+90");
console.assert(overlaps({ day: "d", start_time: "9:00", end_time: "10:00" }, { day: "d", start_time: "9:30", end_time: "10:30" }), "overlaps parcial");
console.assert(!overlaps({ day: "d", start_time: "9:00", end_time: "10:00" }, { day: "d", start_time: "10:00", end_time: "11:00" }), "overlaps encostado");
console.assert(!overlaps({ day: "a", start_time: "9:00", end_time: "10:00" }, { day: "b", start_time: "9:00", end_time: "10:00" }), "overlaps outro dia");

export async function getSavedSchedules(): Promise<Schedule[]> {
    try {
        return JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]");
    } catch (error) {
        console.log("Erro ao buscar agendamentos", error);
        return [];
    }
}

export async function getAllSchedules() {
    return [...SCHEDULES, ...(await getSavedSchedules())];
}

/** Retorna false, sem salvar, se o horário conflita com outro agendamento. */
export async function addSchedule(schedule: Schedule) {
    if ((await getAllSchedules()).some((other) => overlaps(schedule, other))) return false;
    const list = await getSavedSchedules();
    list.push(schedule);
    await AsyncStorage.setItem(KEY, JSON.stringify(list));
    return true;
}

export async function removeSchedule(id: string) {
    const list = (await getSavedSchedules()).filter((item) => item.id !== id);
    await AsyncStorage.setItem(KEY, JSON.stringify(list));
    return list;
}

export function useSavedSchedules() {
    const [list, setList] = useState<Schedule[]>([]);
    useFocusEffect(useCallback(() => {
        getSavedSchedules().then(setList);
    }, []));
    return [list, setList] as const;
}
