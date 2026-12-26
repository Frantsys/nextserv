import type { Coords } from "@/hooks/useLocation";
import type { Place } from "@/types";
import { formatPhone } from "@/utils/format";
import { DEFAULT_CITY } from "@/utils/city";

/** `key` identifica a linha na tela; o serviço novo ainda não tem `id`. */
export type ServiceForm = { key: string; id: string | null; name: string; price: string; duration: string };
export type PeriodForm = { opens: string; closes: string };

/** O formulário como a pessoa digita: tudo em texto. */
export type PlaceFormValues = {
    displayName: string
    category: string
    phone: string
    description: string
    zipCode: string
    street: string
    number: string
    district: string
    city: string
    position: Coords | null
    services: ServiceForm[]
    /** De segunda (0) a domingo (6). Dia sem período é fechado. */
    days: PeriodForm[][]
}

const DAYS = 7;
const WORKDAYS = 5;
const ZIP_DIGITS = 8;
const PHONE_DIGITS = 11;
const MAX_PRICE = 99_999_999.99;
const MAX_NUMBER = 999_999;
const MIN_DURATION = 5;
const MAX_DURATION = 1440;
export const MAX_SERVICES = 50;
export const MAX_PERIODS_PER_DAY = 4;
const TIME = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;
const PRICE = /^\d+(\.\d{1,2})?$/;

let lastKey = 0;
export const newService = (): ServiceForm => ({ key: `novo-${++lastKey}`, id: null, name: "", price: "", duration: "" });
export const newPeriod = (): PeriodForm => ({ opens: "08:00", closes: "18:00" });

export const emptyPlace = (): PlaceFormValues => ({
    displayName: "", category: "", phone: "", description: "", zipCode: "", street: "", number: "", district: "", city: DEFAULT_CITY.name, position: null,
    services: [newService()],
    days: Array.from({ length: DAYS }, (_, day) => (day < WORKDAYS ? [newPeriod()] : [])),
});

const digits = (text: string, max: number) => text.replace(/\D/g, "").slice(0, max);
/** "0800" vira "08:00" enquanto a pessoa digita. */
export const maskTime = (text: string) => digits(text, 4).replace(/^(\d{2})(\d)/, "$1:$2");
export const maskZipCode = (text: string) => digits(text, ZIP_DIGITS).replace(/^(\d{5})(\d)/, "$1-$2");
export const maskInteger = (text: string) => digits(text, 6);

/** Aceita "1.234,50", "40,5" e "40.50". NaN se não for um preço. */
export function parsePrice(text: string) {
    const clean = text.trim();
    const number = clean.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(clean) ? clean.replace(/\./g, "").replace(",", ".") : clean;
    return PRICE.test(number) ? Number(number) : NaN;
}

export function toPlaceForm(place: Place): PlaceFormValues {
    const { address } = place;
    return {
        displayName: place.displayName,
        category: place.category,
        phone: formatPhone(place.phone ?? ""),
        description: place.description ?? "",
        zipCode: maskZipCode(address.zipCode),
        street: address.street,
        number: String(address.number),
        district: address.district,
        city: address.city,
        position: { lat: place.latitude, lng: place.longitude },
        services: place.services.map(({ id, name, price, duration_minutes }) =>
            ({ key: id!, id, name, price: price.toFixed(2).replace(".", ","), duration: String(duration_minutes) })),
        days: Array.from({ length: DAYS }, (_, day) => place.opening_hours
            .filter(({ day_of_week }) => day_of_week === day + 1)
            .map(({ opens_at, closes_at }) => ({ opens: opens_at.slice(0, 5), closes: closes_at.slice(0, 5) }))),
    };
}

/** Os erros da API apontam para `opening_hours[i]`: a posição de cada dia nessa lista. */
export const firstPeriodOf = (days: PeriodForm[][], day: number) =>
    days.slice(0, day).reduce((count, periods) => count + periods.length, 0);

export function toPlace(form: PlaceFormValues): Omit<Place, "id" | "slug"> {
    return {
        displayName: form.displayName.trim(),
        category: form.category.trim(),
        phone: digits(form.phone, PHONE_DIGITS) || null,
        description: form.description.trim() || null,
        address: {
            city: form.city.trim(),
            district: form.district.trim(),
            street: form.street.trim(),
            number: Number(form.number),
            zipCode: form.zipCode,
        },
        latitude: form.position!.lat,
        longitude: form.position!.lng,
        services: form.services.map(({ id, name, price, duration }) =>
            ({ id, name: name.trim(), price: parsePrice(price), duration_minutes: Number(duration) })),
        opening_hours: form.days.flatMap((periods, day) =>
            periods.map(({ opens, closes }) => ({ day_of_week: day + 1, opens_at: opens, closes_at: closes }))),
    };
}

/** Erros com as mesmas chaves da API. Vazio quando está tudo certo. */
export function validatePlace(form: PlaceFormValues) {
    const errors: Record<string, string> = {};
    const required = (key: string, value: string, message: string) => {
        if (!value.trim()) errors[key] = message;
    };

    required("displayName", form.displayName, "Informe o nome do local.");
    required("category", form.category, "Informe a categoria.");
    if (form.phone && digits(form.phone, PHONE_DIGITS).length < PHONE_DIGITS - 1) errors.phone = "Informe o telefone com DDD.";
    if (digits(form.zipCode, ZIP_DIGITS).length !== ZIP_DIGITS) errors["address.zipCode"] = "Informe os 8 números do CEP.";
    required("address.street", form.street, "Informe a rua.");
    if (!form.number || Number(form.number) > MAX_NUMBER) errors["address.number"] = "Informe o número, ou 0 se não tiver.";
    required("address.district", form.district, "Informe o bairro.");
    required("address.city", form.city, "Informe a cidade.");
    if (!form.position) errors.latitude = "Marque no mapa onde fica o local.";

    if (form.services.length === 0) errors.services = "Cadastre pelo menos um serviço.";
    form.services.forEach(({ name, price, duration }, i) => {
        required(`services[${i}].name`, name, "Informe o nome do serviço.");
        const value = parsePrice(price);
        if (Number.isNaN(value) || value > MAX_PRICE) errors[`services[${i}].price`] = "Informe o preço, como 40,00.";
        if (!duration || Number(duration) < MIN_DURATION || Number(duration) > MAX_DURATION) {
            errors[`services[${i}].duration_minutes`] = `De ${MIN_DURATION} a ${MAX_DURATION} minutos.`;
        }
    });

    if (form.days.every((periods) => periods.length === 0)) errors.opening_hours = "Abra pelo menos um dia.";
    form.days.forEach((periods, day) => periods.forEach(({ opens, closes }, i) => {
        const key = `opening_hours[${firstPeriodOf(form.days, day) + i}]`;
        if (!TIME.test(opens) || opens === "24:00") errors[`${key}.opens_at`] = "Use o formato 08:00.";
        else if (!TIME.test(closes)) errors[`${key}.closes_at`] = "Use o formato 18:00.";
        else if (closes <= opens) errors[`${key}.closes_at`] = "O fechamento deve ser depois da abertura.";
        else if (periods.some((other, j) => j < i && opens < other.closes && other.opens < closes)) {
            errors[`${key}.opens_at`] = "Este período se sobrepõe a outro do mesmo dia.";
        }
    }));
    return errors;
}

/** Os títulos das seções do formulário e as chaves de erro de cada uma. */
const SECTIONS: [title: string, keys: RegExp][] = [
    ["Sobre o local", /^(displayName|category|phone|description)$/],
    ["Endereço", /^(address|latitude|longitude)/],
    ["Serviços", /^services/],
    ["Horário de funcionamento", /^opening_hours/],
];

/** O que falta corrigir, por seção. Um erro sem campo na tela aparece com a própria mensagem. */
export function summarizeErrors(errors: Partial<Record<string, string>>) {
    const keys = Object.keys(errors);
    const titles = SECTIONS.filter(([, pattern]) => keys.some((key) => pattern.test(key))).map(([title]) => title);
    if (titles.length === 0) return errors[keys[0]];
    return `Falta corrigir: ${titles.join(", ").replace(/, ([^,]*)$/, " e $1")}.`;
}

console.assert(maskTime("0800") === "08:00" && maskTime("08") === "08" && maskZipCode("59020100") === "59020-100", "máscaras");
console.assert(parsePrice("1.234,50") === 1234.5 && parsePrice("1.200") === 1200 && parsePrice("40.50") === 40.5 && Number.isNaN(parsePrice("4,555")), "parsePrice");
console.assert(Object.keys(validatePlace(emptyPlace())).length === 11, "validatePlace com o formulário vazio");
console.assert(summarizeErrors({}) === undefined && summarizeErrors({ slug: "Já existe." }) === "Já existe.", "summarizeErrors sem seção");
console.assert(summarizeErrors(validatePlace(emptyPlace())) === "Falta corrigir: Sobre o local, Endereço e Serviços.", "summarizeErrors com três seções");
