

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

export type ScheduleState = "pending" | "done" | "canceled"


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

/** O local na página dele. */
export interface EstablishmentDetails extends EstablishmentSearchResultDto {
    /** Só os números, com o DDD. */
    phone: string | null
    description: string | null
    opening_hours: OpeningHours[]
    open_now: boolean
}

/** O que já se sabe do local enquanto os detalhes não chegam. */
export type EstablishmentPreview = EstablishmentSearchResultDto & Partial<EstablishmentDetails>;

/** Avaliação com comentário; `author` é só o primeiro nome. */
export interface Review {
    id: string
    author: string
    stars: number
    comment: string
    day: string
    service_name: string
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
    comment: string | null
    canceled_by: "customer" | "owner" | null
    /** Só quando foi o dono do local que cancelou. */
    cancel_reason: string | null
    /** Alguém da família; null quando é para a própria pessoa. */
    person_name: string | null
}

/** Um agendamento visto pelo dono do local. */
export interface CustomerSchedule extends Pick<Schedule, "id" | "day" | "start_time" | "end_time" | "service" | "state" | "cancelable" | "person_name"> {
    customer_name: string
    /** Só os números, com o DDD. */
    customer_phone: string | null
}

/** Quem entrou. */
export interface Account {
    id: string
    username: string
    email: string
    /** Só os números, com o DDD. */
    phone: string | null
    district: string | null
    reminder_email: boolean
    /** Falso em quem só entra com o Google. */
    has_password: boolean
}

export type Relationship = "child" | "spouse" | "parent" | "sibling" | "grandparent" | "other"

/** Alguém da família, para quem a conta também agenda. */
export interface Person {
    id: string
    name: string
    relationship: Relationship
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
    /** Só os números, com o DDD. */
    phone: string | null
    description: string | null
    address: Address
    latitude: number
    longitude: number
    /** `id` nulo: serviço novo. */
    services: { id: string | null; name: string; price: number; duration_minutes: number }[]
    opening_hours: OpeningHours[]
}

export type PublicPlaceType = "clinic" | "health" | "social" | "documents" | "justice" | "safety" | "citizen";

/** Órgão público. Nulo é o que a fonte não informa. */
export interface PublicPlace {
    id: string
    type: PublicPlaceType
    name: string
    address: string | null
    /** Só os números; pode ser curto, como "135". */
    phone: string | null
    whatsapp: string | null
    hours: string | null
    /** Latitude e longitude vêm juntas, ou nenhuma. */
    latitude: number | null
    longitude: number | null
    services: string[]
    note: string | null
    source: string
    checked_on: string
}

/** Guia "Como fazer". */
export interface PublicGuide {
    id: string
    title: string
    audience: string
    documents: string[]
    cost: string
    steps: string
    source: string
    checked_on: string
}
