

export interface Address {
    city: string
    district: string
    street: string
    number: number
    zipCode: string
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

