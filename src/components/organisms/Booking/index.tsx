import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ChevronLeft, Store, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/services/api";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { IconButton } from "@/components/atoms/IconButton";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { LoadError } from "@/components/molecules/LoadError";
import { Notice } from "@/components/molecules/Notice";
import { BookingCreated } from "@/components/organisms/BookingCreated";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { formatDay, formatPrice, formatTimeRange } from "@/utils/format";
import { WEEK_SHORT, addMinutes } from "@/utils/dates";
import { createSchedule, useAvailability } from "@/services/schedules";
import { useSignedIn } from "@/services/session";
import { colors, shadows } from "@/theme";
import { showToast } from "@/utils/toast";
import { EstablishmentSearchResultDto, Schedule, ServiceDto } from "@/types";
import { useDesktop } from "@/hooks/useDesktop";

const subtle = colors.subtle_foreground["DEFAULT"];
const white = colors.white["DEFAULT"];

const DAYS = 7;
/** Horários do esqueleto quando ainda não se sabe quantos o dia tem. */
const USUAL_TIMES = 10;

type BookingProps = {
    item: EstablishmentSearchResultDto
    service: ServiceDto
    /** Escolha guardada enquanto o visitante entrava na conta. */
    initialDay?: string
    initialTime?: string
    onClose: () => void
}

/** Escolha do dia e do horário. No mobile ocupa a tela; no desktop é o segundo painel. */
export function Booking({ item, service, initialDay, initialTime, onClose }: BookingProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const signedIn = useSignedIn();
    const duration = Number(service.duration_minutes);

    const [chosenDay, setChosenDay] = useState(initialDay);
    const [chosenTime, setChosenTime] = useState(initialTime ?? null);
    const [conflict, setConflict] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [askLogin, setAskLogin] = useState(false);
    const [created, setCreated] = useState<Schedule | null>(null);

    const slotAt = (start: string) => ({ start_time: start, end_time: addMinutes(start, duration) });
    const { data: days, error, loading, retry } = useAvailability(item.id, service.id);
    const ready = !loading && !error;
    const closed = ready && !!days?.every(({ times }) => times.length === 0);
    // a escolha pode vir da URL, então só vale se for uma opção da tela
    const kept = days?.find(({ day, times }) => day === chosenDay && times.length > 0);
    const shown = kept
        ?? days?.find(({ times }) => times.some(({ available }) => available))
        ?? days?.find(({ times }) => times.length > 0);
    const time = ready && kept?.times.some(({ start_time, available }) => available && start_time === chosenTime) ? chosenTime : null;

    function choose(newDay: string, newTime: string | null) {
        setChosenDay(newDay);
        setChosenTime(newTime);
        setConflict(null);
    }

    async function confirm() {
        if (!time || !shown) return;
        if (!signedIn) return setAskLogin(true);
        setSaving(true);
        try {
            setCreated(await createSchedule({ serviceId: service.id, day: shown.day, start_time: time }));
        } catch (failure) {
            const { status, message } = failure as ApiError;
            // 400: o horário passou, ou o local mudou o funcionamento, com a tela aberta
            if (status === 409 || status === 400) {
                setChosenTime(null);
                setConflict(message);
                retry();
            } else if (status === 401) {
                setAskLogin(true);
            } else if (status === 0) {
                // a API pode ter agendado sem a resposta chegar: os horários recarregados mostram
                showToast("error", "Sem resposta. Veja sua agenda antes de tentar de novo.");
                retry();
            } else {
                showToast("error", "Não foi possível agendar");
            }
        }
        setSaving(false);
    }

    const slot = { width: desktop ? "20%" : "25%", padding: 4 } as const;
    const mobileTop = !desktop && { paddingTop: Math.max(insets.top, 47) + 12 };

    if (created) return <BookingCreated schedule={created} item={item} />;

    return (
        <View style={[styles.container, !desktop && styles.screen]}>
            <ScrollView style={desktop ? styles.scrollDesktop : styles.scroll} contentContainerStyle={[styles.content, mobileTop]}>
                <View style={styles.header}>
                    {!desktop && <IconButton icon={ChevronLeft} label="Voltar" onPress={onClose} />}
                    <Txt variant={desktop ? "h2" : "h1"} level={desktop ? 2 : 1} style={styles.fill}>Agendar</Txt>
                    {desktop && <IconButton icon={X} label="Fechar agendamento" onPress={onClose} />}
                </View>

                <View style={styles.summary}>
                    <IconTile icon={Store} />
                    <View style={styles.fill}>
                        <Txt variant="h3">{service.name} · {service.duration_minutes} min · {formatPrice(service.price)}</Txt>
                        <Txt variant="bodySm" color={subtle}>{item.displayName}</Txt>
                    </View>
                </View>

                {closed && <Notice type="info" message="Sem horários nos próximos 7 dias." />}

                {!closed && (days || !error) && (
                    <View style={styles.section}>
                        <Txt variant="h2" level={desktop ? 3 : 2}>Escolha o dia</Txt>
                        <View style={styles.days}>
                            {days ? days.map(({ day, times }) => {
                                const selected = day === shown?.day;
                                const color = selected ? white : times.length === 0 ? subtle : colors.foreground["DEFAULT"];
                                return (
                                    <Chip
                                        key={day}
                                        selected={selected}
                                        disabled={times.length === 0 || (saving && !selected)}
                                        onPress={() => choose(day, chosenTime)}
                                        accessibilityLabel={times.length === 0 ? `${formatDay(day)}, fechado` : formatDay(day)}
                                        style={styles.day}
                                    >
                                        <Txt variant="label" color={color}>{WEEK_SHORT[new Date(`${day}T12:00`).getDay()]}</Txt>
                                        <Txt variant="h3" color={color}>{Number(day.slice(-2))}</Txt>
                                    </Chip>
                                );
                            }) : Array.from({ length: DAYS }, (_, i) => <View key={i} style={[styles.day, styles.skeleton]} />)}
                        </View>
                    </View>
                )}

                {!closed && (
                    <View style={styles.section}>
                        <Txt variant="h2" level={desktop ? 3 : 2}>Escolha o horário</Txt>
                        {conflict && <Notice type="error" message={conflict} detail="Escolha outro horário." />}
                        {ready && !shown?.times.some(({ available }) => available) && (
                            <Notice type="info" message="Nenhum horário livre neste dia. Escolha outro dia." />
                        )}
                        {error ? <LoadError error={error} onRetry={retry} compact /> : loading ? (
                            <View style={styles.times} accessible accessibilityLabel="Carregando horários" role="status">
                                {Array.from({ length: shown?.times.length ?? USUAL_TIMES }, (_, i) => (
                                    <View key={i} style={slot}>
                                        <View style={[styles.time, styles.skeleton]} />
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <View style={styles.times}>
                                {shown?.times.map(({ start_time, available }) => {
                                    const selected = start_time === time;
                                    return (
                                        <View key={start_time} style={slot}>
                                            <Chip
                                                selected={selected}
                                                disabled={!available || (saving && !selected)}
                                                onPress={() => choose(shown.day, start_time)}
                                                accessibilityLabel={available ? start_time : `${start_time}, ocupado`}
                                                style={styles.time}
                                            >
                                                <Txt
                                                    variant={selected ? "h3" : "body"}
                                                    color={selected ? white : available ? undefined : subtle}
                                                    style={!available && styles.struck}
                                                >
                                                    {start_time}
                                                </Txt>
                                            </Chip>
                                        </View>
                                    );
                                })}
                            </View>
                        )}
                        {!error && <Txt variant="bodySm" color={subtle}>Riscado: ocupado</Txt>}
                    </View>
                )}
            </ScrollView>

            <View style={[styles.footer, !desktop && { paddingBottom: Math.max(insets.bottom, 24) + 8 }]}>
                <View style={styles.fill} accessibilityLiveRegion="polite">
                    {time && shown ? (
                        <>
                            <Txt variant="bodySm">{formatDay(shown.day)}</Txt>
                            <Txt variant="h3">{formatTimeRange(slotAt(time))}</Txt>
                        </>
                    ) : (
                        <Txt variant="bodySm">Escolha um horário</Txt>
                    )}
                </View>
                <Button label={saving ? "Confirmando..." : "Confirmar"} disabled={!time || saving} onPress={confirm} style={styles.confirm} />
            </View>

            <GuestDialog
                visible={askLogin}
                title="Entre para agendar"
                text="Você precisa de uma conta para confirmar o horário. Vamos guardar sua escolha."
                // chosenDay e chosenTime: se a sessão terminar, os horários recarregam com o diálogo aberto
                detail={askLogin && chosenDay && chosenTime ? `${formatDay(chosenDay)}, ${formatTimeRange(slotAt(chosenTime))}` : undefined}
                returnTo={{ id: item.id, service: service.id, day: chosenDay, time: chosenTime ?? undefined }}
                onClose={() => setAskLogin(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexShrink: 1,
        minHeight: 0,
    },
    screen: {
        flex: 1,
        backgroundColor: white,
    },
    scroll: {
        flex: 1,
    },
    scrollDesktop: {
        flexGrow: 0,
        flexShrink: 1,
    },
    content: {
        gap: 24,
        padding: 24,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    summary: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    section: {
        gap: 12,
    },
    days: {
        flexDirection: "row",
        gap: 5,
    },
    day: {
        flex: 1,
        height: 64,
    },
    // cada horário tem 4 de respiro em volta
    times: {
        flexDirection: "row",
        flexWrap: "wrap",
        margin: -4,
    },
    time: {
        height: 48,
    },
    skeleton: {
        borderRadius: 12,
        backgroundColor: colors.selected["DEFAULT"],
    },
    struck: {
        textDecorationLine: "line-through",
    },
    footer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        padding: 24,
        backgroundColor: white,
        boxShadow: shadows.sheet,
    },
    confirm: {
        width: 186,
    },
});
