import { Bbox } from "@/services/establishments";
import { Coords } from "@/hooks/useLocation";
import { EstablishmentSearchResultDto } from "@/types";

export type MapPin = Coords & { id: string; name: string; selected?: boolean };

export const pinOf = ({ id, displayName, latitude, longitude }: EstablishmentSearchResultDto, selected = false): MapPin =>
    ({ id, name: displayName, lat: latitude, lng: longitude, selected });

/** Quanto de cada lado do mapa fica embaixo de painéis, em pontos. */
export type Cover = { top: number; right: number; bottom: number; left: number };

export type MapProps = {
    pins: MapPin[]
    you: Coords | null
    /** Enquadra só este ponto, sem desenhá-lo. */
    around?: Coords | null
    cover: Cover
    /** Falso só mostra o mapa, sem mover nem aproximar. */
    interactive?: boolean
    /** Falso deixa o mapa onde a pessoa o pôs, mesmo que os pinos mudem. */
    fit?: boolean
    /** Mudar o valor enquadra de novo. */
    frameKey?: string | number
    onPinPress?: (id: string) => void
    /** A pessoa moveu o mapa: recebe a área que os painéis não cobrem. Null quando o mapa se enquadra de novo. */
    onMove?: (area: Bbox | null) => void
}

// Sem chave e com uso comercial liberado. Os créditos do mapa são obrigatórios
export const MAP_STYLE = process.env.EXPO_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";

export const BRAZIL: Bbox = [-74, -34, -34, 6];

const NEAR_DEGREES = 0.3; // cerca de 30 km
const MIN_SPAN_DEGREES = 0.006; // cerca de 600 m: um pino sozinho não aproxima até o chão
/** Faixa dos créditos, no pé do mapa. */
export const CREDITS_HEIGHT = 40;
// O pino fica acima do ponto que marca
const MARGIN: Cover = { top: 40, right: 28, bottom: CREDITS_HEIGHT, left: 28 };
const MIN_FREE = 40;

function range(values: number[]) {
    const min = Math.min(...values), max = Math.max(...values);
    const extra = Math.max(0, MIN_SPAN_DEGREES - (max - min)) / 2;
    return [min - extra, max + extra];
}

export const BRAZIL_FRAME = BRAZIL.join();

/** O que o mapa deve mostrar: os pinos e, se estiver perto deles, a pessoa. */
export function frameOf(pins: Coords[], you: Coords | null): Bbox {
    const near = you && pins.some((pin) => Math.abs(pin.lat - you.lat) < NEAR_DEGREES && Math.abs(pin.lng - you.lng) < NEAR_DEGREES);
    const points = you && (near || pins.length === 0) ? [...pins, you] : pins;
    if (points.length === 0) return BRAZIL;
    const [south, north] = range(points.map(({ lat }) => lat));
    const [west, east] = range(points.map(({ lng }) => lng));
    return [west, south, east, north];
}

type Size = { width: number; height: number };

/** Margens do enquadramento. Se os painéis cobrem quase tudo, ignora-os: sem espaço o mapa não se moveria. */
export function framePadding(cover: Cover, { width, height }: Size): Cover {
    const fitsX = width - cover.left - cover.right - MARGIN.left - MARGIN.right >= MIN_FREE;
    const fitsY = height - cover.top - cover.bottom - MARGIN.top - MARGIN.bottom >= MIN_FREE;
    return {
        left: MARGIN.left + (fitsX ? cover.left : 0),
        right: MARGIN.right + (fitsX ? cover.right : 0),
        top: MARGIN.top + (fitsY ? cover.top : 0),
        bottom: MARGIN.bottom + (fitsY ? cover.bottom : 0),
    };
}

const clamp = (value: number, limit: number) => Number(Math.min(limit, Math.max(-limit, value)).toFixed(5));

/** Desconta dos limites do mapa a parte embaixo dos painéis. */
export function visibleArea([west, south, east, north]: Bbox, cover: Cover, { width, height }: Size): Bbox {
    const lng = (x: number) => west + ((east - west) * x) / width;
    const lat = (y: number) => north - ((north - south) * y) / height;
    return [
        clamp(lng(cover.left), 180), clamp(lat(height - cover.bottom), 90),
        clamp(lng(width - cover.right), 180), clamp(lat(cover.top), 90),
    ];
}

console.assert(frameOf([{ lat: -5, lng: -35 }], { lat: -23, lng: -46 }).join() === "-35.003,-5.003,-34.997,-4.997", "frameOf ignora a pessoa distante");
console.assert(visibleArea([0, 0, 10, 10], { left: 50, right: 0, top: 0, bottom: 20 }, { width: 100, height: 100 }).join() === "5,2,10,10", "visibleArea");
