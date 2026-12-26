import { Bbox } from "@/services/establishments";
import { Coords } from "@/hooks/useLocation";
import { EstablishmentSearchResultDto, PublicPlace } from "@/types";
import { DEFAULT_CITY } from "@/utils/city";
import { positionOf } from "@/utils/publicPlace";

export type MapPin = Coords & { id: string; name: string; selected?: boolean };

export const pinOf = ({ id, displayName, latitude, longitude }: EstablishmentSearchResultDto, selected = false): MapPin =>
    ({ id, name: displayName, lat: latitude, lng: longitude, selected });

/** Os pinos dos órgãos públicos; os que não têm posição ficam só na lista. */
export const publicPinsOf = (places: PublicPlace[], selectedId?: string | null): MapPin[] => places.flatMap((place) => {
    const position = positionOf(place);
    return position ? [{ id: place.id, name: place.name, ...position, selected: place.id === selectedId }] : [];
});

/** Quanto de cada lado do mapa fica embaixo de painéis, em pontos. */
export type Cover = { top: number; right: number; bottom: number; left: number };

export type MapProps = {
    pins: MapPin[]
    you: Coords | null
    /** Centraliza este ponto, sem desenhá-lo, deixando à vista os pinos mais próximos dele. */
    around?: Coords | null
    cover: Cover
    /** Falso só mostra o mapa, sem mover nem aproximar. */
    interactive?: boolean
    /** Falso deixa o mapa onde a pessoa o pôs, mesmo que os pinos mudem. */
    fit?: boolean
    /** Mudar o valor enquadra de novo. */
    frameKey?: string | number
    /** Começa de onde o último mapa com esta opção parou, para a troca de tela parecer um mapa só. */
    keepView?: boolean
    onPinPress?: (id: string) => void
    /** A pessoa moveu o mapa: recebe a área que os painéis não cobrem. Null quando o mapa se enquadra de novo. */
    onMove?: (area: Bbox | null) => void
}

// Sem chave e com uso comercial liberado. Os créditos do mapa são obrigatórios
export const MAP_STYLE = process.env.EXPO_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";

const NEAR_DEGREES = 0.3; // cerca de 30 km
const MIN_SPAN_DEGREES = 0.006; // cerca de 600 m: um pino sozinho não aproxima até o chão
/** Faixa dos créditos, no pé do mapa. */
export const CREDITS_HEIGHT = 40;
const FOCUS_NEIGHBORS = 3;
const MAX_FOCUS_DEGREES = 0.012; // cerca de 1,3 km para cada lado
// O pino fica acima do ponto que marca
const MARGIN: Cover = { top: 40, right: 28, bottom: CREDITS_HEIGHT, left: 28 };
const MIN_FREE = 40;

function range(values: number[]) {
    const min = Math.min(...values), max = Math.max(...values);
    const extra = Math.max(0, MIN_SPAN_DEGREES - (max - min)) / 2;
    return [min - extra, max + extra];
}

const CITY_DEGREES = 0.02; // cerca de 2 km para cada lado
export const CITY: Bbox = [
    DEFAULT_CITY.lng - CITY_DEGREES, DEFAULT_CITY.lat - CITY_DEGREES,
    DEFAULT_CITY.lng + CITY_DEGREES, DEFAULT_CITY.lat + CITY_DEGREES,
];
export const CITY_FRAME = CITY.join();

/** No aparelho, onde o último mapa com `keepView` parou. Na web, essas telas usam o mesmo mapa. */
export const lastView: { current: { center: [number, number]; zoom: number } | null } = { current: null };

const isNear = (a: Coords, b: Coords) => Math.abs(a.lat - b.lat) < NEAR_DEGREES && Math.abs(a.lng - b.lng) < NEAR_DEGREES;

/** O ponto no centro, com os vizinhos mais próximos à vista. Os distantes não afastam o mapa. */
export function focusOf(point: Coords, pins: Coords[]): Bbox {
    const distances = pins
        .map((pin) => Math.max(Math.abs(pin.lat - point.lat), Math.abs(pin.lng - point.lng)))
        .filter((distance) => distance <= MAX_FOCUS_DEGREES)
        .sort((a, b) => a - b)
        // o próprio ponto, se tiver pino, está entre eles, com distância zero
        .slice(0, FOCUS_NEIGHBORS + 1);
    const half = Math.max(MIN_SPAN_DEGREES / 2, ...distances);
    return [point.lng - half, point.lat - half, point.lng + half, point.lat + half];
}

/** O que o mapa deve mostrar: os pinos e, se estiver perto deles, a pessoa. Sem ela, só os da cidade padrão, se houver. */
export function frameOf(pins: Coords[], you: Coords | null): Bbox {
    const inCity = you ? [] : pins.filter((pin) => isNear(pin, DEFAULT_CITY));
    const near = you && pins.some((pin) => isNear(pin, you));
    const points = you && (near || pins.length === 0) ? [...pins, you] : inCity.length > 0 ? inCity : pins;
    if (points.length === 0) return CITY;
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
console.assert(frameOf([{ lat: -7, lng: -37.3 }, { lat: -23, lng: -46 }], null).join() === "-37.303,-7.003,-37.297,-6.997", "frameOf sem a pessoa fica na cidade padrão");
console.assert(focusOf({ lat: 0, lng: 0 }, [{ lat: 0, lng: 0 }, { lat: 0.01, lng: 0 }, { lat: 5, lng: 0 }]).join() === "-0.01,-0.01,0.01,0.01", "focusOf ignora o vizinho distante");
console.assert(visibleArea([0, 0, 10, 10], { left: 50, right: 0, top: 0, bottom: 20 }, { width: 100, height: 100 }).join() === "5,2,10,10", "visibleArea");
