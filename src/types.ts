

export interface Address {
    city: string
    district: string
    street: string
    number: number
    zipCode: string
}

/** Uma categoria em uso e quantos locais ela tem. */
export interface Category {
    name: string
    count: number
}

export type TagType = "closer" | "best_price" | "best_rating"

export type ScheduleState = "pending" | "done"


export interface ServiceDto {
    id: string
    name: string
    price: number
    duration_minutes: string

}

export interface EstablishmentDto {
    id: string
    slug: string
    displayName: string
    category: string
}

export interface EstablishmentSearchResultDto {
    id: string,
    slug: string

    displayName: string
    address: Address
    category: string
    /** null enquanto ninguém avaliou. */
    rating: number | null
    rating_count: number
    latitude: number
    longitude: number

    tags: TagType[]
    /** null quando a busca não leva a localização. */
    proximity_meters: number | null

    services: ServiceDto[]
}

export interface Schedule {
    id: string

    day: string
    start_time: string
    end_time: string

    service: ServiceDto
    establishment: EstablishmentDto
    state: ScheduleState
    /** Ainda não começou. */
    cancelable: boolean
    /** Nota de 1 a 5 dada por quem foi atendido. */
    stars: number | null
}



/** Dia de 1 (segunda) a 7 (domingo) e horas como "08:00". */
export interface OpeningHours {
    day_of_week: number
    opens_at: string
    closes_at: string
}

/** Um local visto por quem o cadastrou. */
export interface Place {
    id: string
    slug: string
    displayName: string
    category: string
    address: Address
    latitude: number
    longitude: number
    /** `id` nulo: serviço novo. */
    services: { id: string | null; name: string; price: number; duration_minutes: number }[]
    opening_hours: OpeningHours[]
}
