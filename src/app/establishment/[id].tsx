import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/atoms/Button";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Heart, Star, Store } from "lucide-react-native";
import { useEffect, useState } from "react";
import Toast from "react-native-toast-message";
import { ESTABLISHMENTS, SCHEDULES } from "@/mocks";
import { isFavorite, setFavorite } from "@/favorites";
import { WEEK_SHORT, addMinutes, addSchedule, overlaps, toDay, useSavedSchedules } from "@/schedules";
import { ServiceDto } from "@/types";
import { colors, fonts } from "@/theme";

const BOOKING_DAYS = 7;
const OPENING_HOUR = 8;
const CLOSING_HOUR = 18;

// começa amanhã para não oferecer horário que já passou
const DAYS = Array.from({ length: BOOKING_DAYS }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d;
});
const TIMES = Array.from({ length: CLOSING_HOUR - OPENING_HOUR }, (_, i) => `${OPENING_HOUR + i}:00`);

type ChipProps = { label: string; selected: boolean; disabled?: boolean; onPress: () => void };

function Chip({ label, selected, disabled = false, onPress }: ChipProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={[styles.chip, selected && styles.chipSelected, disabled && styles.chipDisabled]}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
        >
            <Text style={[styles.chipText, selected && styles.chipTextSelected, disabled && styles.chipTextDisabled]}>
                {label}
            </Text>
        </Pressable>
    );
}

export default function EstablishmentDetails() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { id } = useLocalSearchParams<{ id: string }>();
    // shortcut: busca nos mocks, trocar pela API quando existir
    const item = ESTABLISHMENTS.find((e) => e.id === id);
    const [favorite, setFavoriteState] = useState(false);
    const [bookingId, setBookingId] = useState<string | null>(null);
    const [day, setDay] = useState<string | null>(null);
    const [time, setTime] = useState<string | null>(null);
    const [saved, setSaved] = useSavedSchedules();
    const booked = [...SCHEDULES, ...saved];

    useEffect(() => {
        if (id) isFavorite(id).then(setFavoriteState);
    }, [id]);

    async function toggleFavorite() {
        const value = !favorite;
        setFavoriteState(value);
        try {
            await setFavorite(id, value);
            Toast.show({
                type: "success",
                text1: "Sucesso!",
                text2: value ? "Salvo nos favoritos" : "Removido dos favoritos",
            });
        } catch (error) {
            console.log("Erro ao salvar favorito", error);
            setFavoriteState(!value);
            Toast.show({ type: "error", text1: "Erro", text2: "Não foi possível salvar" });
        }
    }

    function openBooking(serviceId: string) {
        setBookingId(serviceId);
        setDay(null);
        setTime(null);
    }

    const slotOf = (service: ServiceDto, slotDay: string, start: string) => ({
        day: slotDay,
        start_time: start,
        end_time: addMinutes(start, Number(service.duration_minutes)),
    });

    const isTaken = (service: ServiceDto, start: string) =>
        !!day && booked.some((other) => overlaps(slotOf(service, day, start), other));

    async function confirmBooking(service: ServiceDto) {
        if (!item || !day || !time) return;
        const schedule = {
            id: Date.now().toString(),
            ...slotOf(service, day, time),
            state: "pending" as const,
            service,
            establishment: { id: item.id, slug: item.slug, displayName: item.displayName, category: item.category },
        };
        try {
            if (!(await addSchedule(schedule))) {
                Toast.show({ type: "error", text1: "Horário ocupado", text2: "Você já tem um agendamento nesse horário" });
                return;
            }
            setSaved([...saved, schedule]);
            setBookingId(null);
            Toast.show({ type: "success", text1: "Agendamento criado", text2: `${service.name} às ${time}` });
        } catch (error) {
            console.log("Erro ao salvar agendamento", error);
            Toast.show({ type: "error", text1: "Erro", text2: "Não foi possível agendar" });
        }
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
            <Button
                variant="outline"
                styles={styles.backButton}
                accessibilityLabel="Voltar"
                onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
            >
                <ChevronLeft size={24} color={colors.foreground["DEFAULT"]} />
            </Button>

            {!item ? (
                <Text style={styles.empty}>Estabelecimento não encontrado.</Text>
            ) : (
                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.header}>
                        <View style={styles.icon}>
                            <Store size={32} color={colors.primary["DEFAULT"]} strokeWidth={1.8} />
                        </View>
                        <View style={styles.headerText}>
                            <Text style={styles.title}>{item.displayName}</Text>
                            <Text style={styles.muted}>{item.category}</Text>
                        </View>
                        <View style={styles.rating}>
                            <Star size={16} color={colors.rating["DEFAULT"]} fill={colors.rating["DEFAULT"]} />
                            <Text style={styles.ratingText}>{item.rating.toFixed(1).replace(".", ",")}</Text>
                        </View>
                    </View>

                    <Text style={styles.muted}>
                        {item.address.street}, {item.address.number} - {item.address.district}, {item.address.city}
                    </Text>

                    <Button variant={favorite ? "primary" : "outline"} onPress={toggleFavorite}>
                        <View style={styles.favoriteInner}>
                            <Heart
                                size={20}
                                color={favorite ? colors.white["DEFAULT"] : colors.primary["DEFAULT"]}
                                fill={favorite ? colors.white["DEFAULT"] : "none"}
                            />
                            <Text style={[styles.favoriteLabel, favorite && { color: colors.white["DEFAULT"] }]}>
                                {favorite ? "Remover dos favoritos" : "Favoritar"}
                            </Text>
                        </View>
                    </Button>

                    <Text style={styles.section}>Serviços</Text>
                    {item.services.map((s) => (
                        <View key={s.id} style={styles.service}>
                            <View style={styles.serviceRow}>
                                <View>
                                    <Text style={styles.serviceName}>{s.name}</Text>
                                    <Text style={styles.muted}>{s.duration_minutes} min</Text>
                                </View>
                                <Text style={styles.price}>R$ {s.price.toFixed(2).replace(".", ",")}</Text>
                            </View>

                            {bookingId !== s.id ? (
                                <Button variant="outline" onPress={() => openBooking(s.id)}>
                                    <Text style={styles.outlineLabel}>Agendar</Text>
                                </Button>
                            ) : (
                                <View style={styles.booking}>
                                    <Text style={styles.bookingLabel}>Dia</Text>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                                        {DAYS.map((d) => (
                                            <Chip
                                                key={toDay(d)}
                                                label={`${WEEK_SHORT[d.getDay()]} ${d.getDate()}`}
                                                selected={toDay(d) === day}
                                                onPress={() => {
                                                    setDay(toDay(d));
                                                    setTime(null);
                                                }}
                                            />
                                        ))}
                                    </ScrollView>
                                    <Text style={styles.bookingLabel}>Horário</Text>
                                    <View style={styles.timeGrid}>
                                        {TIMES.map((t) => (
                                            <Chip
                                                key={t}
                                                label={t}
                                                selected={t === time}
                                                disabled={isTaken(s, t)}
                                                onPress={() => setTime(t)}
                                            />
                                        ))}
                                    </View>
                                    <View style={styles.bookingActions}>
                                        <Button variant="light" onPress={() => setBookingId(null)}>
                                            <Text style={styles.outlineLabel}>Cancelar</Text>
                                        </Button>
                                        <Button disabled={!day || !time} onPress={() => confirmBooking(s)}>
                                            <Text style={[styles.primaryLabel, (!day || !time) && styles.labelDisabled]}>
                                                Confirmar
                                            </Text>
                                        </Button>
                                    </View>
                                </View>
                            )}
                        </View>
                    ))}
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 24,
        backgroundColor: colors.background["DEFAULT"],
    },
    backButton: {
        width: 48,
        height: 48,
        marginBottom: 16,
    },
    content: {
        gap: 16,
        paddingBottom: 32,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    icon: {
        width: 64,
        height: 64,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontFamily: fonts.heading.semiBold,
        fontSize: 22,
        color: colors.foreground["DEFAULT"],
    },
    rating: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    ratingText: {
        fontFamily: fonts.sans.medium,
        fontSize: 14,
        color: colors.foreground["DEFAULT"],
    },
    muted: {
        fontFamily: fonts.sans.regular,
        fontSize: 13,
        color: colors.subtle_foreground["DEFAULT"],
    },
    favoriteInner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    favoriteLabel: {
        fontFamily: fonts.heading.semiBold,
        fontSize: 16,
        color: colors.primary["DEFAULT"],
    },
    section: {
        marginTop: 8,
        fontFamily: fonts.sans.medium,
        fontSize: 16,
        color: colors.foreground["DEFAULT"],
    },
    service: {
        gap: 12,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
    },
    serviceRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    booking: {
        gap: 8,
    },
    bookingLabel: {
        fontFamily: fonts.sans.medium,
        fontSize: 13,
        color: colors.foreground["DEFAULT"],
    },
    chips: {
        gap: 8,
    },
    timeGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["DEFAULT"],
        backgroundColor: colors.white["DEFAULT"],
    },
    chipSelected: {
        borderColor: colors.primary["DEFAULT"],
        backgroundColor: colors.primary["DEFAULT"],
    },
    chipDisabled: {
        borderColor: colors.border["80"],
        backgroundColor: colors.muted["DEFAULT"],
    },
    chipText: {
        fontFamily: fonts.sans.medium,
        fontSize: 13,
        color: colors.foreground["DEFAULT"],
    },
    chipTextSelected: {
        color: colors.white["DEFAULT"],
    },
    chipTextDisabled: {
        color: colors.muted_foreground["DEFAULT"],
        textDecorationLine: "line-through",
    },
    labelDisabled: {
        color: colors.muted_foreground["DEFAULT"],
    },
    bookingActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
        marginTop: 4,
    },
    outlineLabel: {
        fontFamily: fonts.sans.medium,
        fontSize: 15,
        color: colors.primary["DEFAULT"],
    },
    primaryLabel: {
        fontFamily: fonts.sans.medium,
        fontSize: 15,
        color: colors.white["DEFAULT"],
    },
    serviceName: {
        fontFamily: fonts.sans.medium,
        fontSize: 15,
        color: colors.foreground["DEFAULT"],
    },
    price: {
        fontFamily: fonts.sans.medium,
        fontSize: 15,
        color: colors.primary["DEFAULT"],
    },
    empty: {
        fontFamily: fonts.sans.medium,
        fontSize: 16,
        color: colors.foreground["DEFAULT"],
    },
});
