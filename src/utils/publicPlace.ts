import { FileText, HandHeart, HeartPulse, Landmark, LucideIcon, Scale, ShieldCheck, Stethoscope } from "@/icons";
import type { Coords } from "@/hooks/useLocation";
import { PublicPlace, PublicPlaceType } from "@/types";
import { normalize } from "@/utils/category";

export const PLACE_TYPES: Record<PublicPlaceType, { label: string; icon: LucideIcon }> = {
    clinic: { label: "Postos de saúde", icon: Stethoscope },
    health: { label: "Hospitais e especialidades", icon: HeartPulse },
    social: { label: "Assistência social", icon: HandHeart },
    documents: { label: "Documentos e impostos", icon: FileText },
    justice: { label: "Justiça", icon: Scale },
    safety: { label: "Segurança", icon: ShieldCheck },
    citizen: { label: "Atendimento ao cidadão", icon: Landmark },
};

export const NOT_INFORMED = "Não informado";

const EARTH_METERS = 6371000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Distância em linha reta, em metros. */
function metersBetween(a: Coords, b: Coords) {
    const half = Math.sin(radians(b.lat - a.lat) / 2) ** 2
        + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(radians(b.lng - a.lng) / 2) ** 2;
    return Math.round(2 * EARTH_METERS * Math.asin(Math.sqrt(half)));
}

/** A posição no mapa, se a fonte a informa. */
export const positionOf = ({ latitude, longitude }: PublicPlace): Coords | null =>
    latitude === null || longitude === null ? null : { lat: latitude, lng: longitude };

type Search = { text: string; type?: PublicPlaceType; coords: Coords | null };

/** Os que têm todas as palavras do texto, do mais perto ao mais longe. Sem a localização, vale a ordem da API. */
export function searchPlaces(places: PublicPlace[], { text, type, coords }: Search) {
    const words = normalize(text).split(/\s+/);
    return places
        .filter((place) => !type || place.type === type)
        .filter((place) => {
            const content = normalize([place.name, PLACE_TYPES[place.type].label, place.address, ...place.services].join(" "));
            return words.every((word) => content.includes(word));
        })
        .map((place) => {
            const position = positionOf(place);
            return { place, distance: coords && position ? metersBetween(coords, position) : null };
        })
        .sort((a, b) => (a.distance === b.distance ? 0 : (a.distance ?? Infinity) - (b.distance ?? Infinity)));
}

const example = (name: string, latitude: number | null): PublicPlace => ({
    id: name, type: "clinic", name, address: null, phone: null, whatsapp: null, hours: null, latitude,
    longitude: latitude === null ? null : 0, services: [], note: null, source: "", checked_on: "",
});
const found = searchPlaces([example("Posto São José", null), example("Posto José Sul", 2), example("Posto José Norte", 1), example("INSS", 0)],
    { text: " jose POSTO", coords: { lat: 0, lng: 0 } });
console.assert(found.map(({ place }) => place.name).join() === "Posto José Norte,Posto José Sul,Posto São José", "searchPlaces");
console.assert(Math.abs(found[0].distance! - 111195) < 5, "metersBetween");
