import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CalendarX, Lock } from "lucide-react-native";
import { ApiError } from "@/api";
import { Txt } from "@/components/atoms/Txt";
import { Dialog } from "@/components/molecules/Dialog";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { ScheduleItem, ScheduleItemSkeleton } from "@/components/molecules/ScheduleItem";
import { StarRating } from "@/components/molecules/StarRating";
import { Calendar } from "@/components/organisms/Calendar";
import { formatDay, formatTime, formatTimeRange } from "@/format";
import { cancelSchedule, rateSchedule, toDay, useSchedules } from "@/schedules";
import { useSignedIn } from "@/session";
import { colors, shadows } from "@/theme";
import { showToast } from "@/toast";
import { Schedule } from "@/types";
import { useDesktop } from "@/useDesktop";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const describe = (schedule: Schedule) =>
    `${schedule.service.name}, ${schedule.establishment.displayName}. ${formatDay(schedule.day)}, ${formatTimeRange(schedule)}.`;

export default function ScheduleScreen() {
    const router = useRouter();
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const signedIn = useSignedIn();
    // vêm da confirmação do agendamento, para abrir no dia dele
    const { day, created } = useLocalSearchParams<{ day?: string; created?: string }>();
    const { data, error, refreshing, retry, change } = useSchedules();
    const schedules = data ?? [];
    const [selected, setSelected] = useState(() => toDay(new Date()));
    const [toCancel, setToCancel] = useState<Schedule | null>(null);
    // 0 enquanto nenhuma estrela foi escolhida
    const [toRate, setToRate] = useState<{ schedule: Schedule; stars: number } | null>(null);

    useEffect(() => {
        if (day && ISO_DAY.test(day)) setSelected(day);
    }, [day, created]);

    const schedulesOn = (value: string) => schedules.filter((schedule) => schedule.day === value);
    const items = schedulesOn(selected).sort((a, b) => formatTime(a.start_time).localeCompare(formatTime(b.start_time)));

    async function cancel(id: string) {
        setToCancel(null);
        try {
            await cancelSchedule(id);
        } catch (failure) {
            const { status, message } = failure as ApiError;
            // no 401 a sessão já avisou que terminou
            if (status === 401) return;
            // já começou: a nova busca tira o botão
            if (status === 409) {
                showToast("error", message);
                return change((current) => current);
            }
            // 404: já foi cancelado, talvez em outro aparelho
            if (status !== 404) return showToast("error", "Não foi possível cancelar");
        }
        change((current) => current.filter((schedule) => schedule.id !== id));
        showToast("success", "Agendamento cancelado");
    }

    async function rate(id: string, stars: number) {
        setToRate(null);
        try {
            await rateSchedule(id, stars);
        } catch (failure) {
            const { status, message } = failure as ApiError;
            if (status === 401) return;
            if (status !== 404 && status !== 409) return showToast("error", "Não foi possível avaliar");
            // a agenda mudou em outro aparelho
            showToast("error", message);
            return change((current) => current);
        }
        change((current) => current.map((schedule) => (schedule.id === id ? { ...schedule, stars } : schedule)));
        showToast("success", "Avaliação enviada");
    }

    const title = <Txt variant="h1" level={1}>Agenda</Txt>;
    const calendar = <Calendar selected={selected} onSelect={setSelected} countOn={(value) => schedulesOn(value).length} />;
    const dayPanel = !signedIn ? (
        <EmptyState
            icon={Lock}
            title="Entre para ver sua agenda"
            text="Seus agendamentos ficam salvos na sua conta."
            action={{ label: "Entrar", onPress: () => router.push({ pathname: "/login", params: { next: "schedule" } }) }}
            secondaryAction={{ label: "Cadastrar", onPress: () => router.push({ pathname: "/signup", params: { next: "schedule" } }) }}
        />
    ) : (
        <>
            <View accessibilityLiveRegion="polite">
                <Txt variant="h2" level={2}>{formatDay(selected)}</Txt>
                {items.length > 0 && (
                    <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>
                        {items.length} {items.length === 1 ? "agendamento" : "agendamentos"}
                    </Txt>
                )}
            </View>
            {error && <LoadError error={error} onRetry={retry} compact={items.length > 0} />}
            {/* vazio e atualizando: pode ser o dia de um agendamento recém-criado */}
            {!error && items.length === 0 && (!data || refreshing) && (
                <View style={styles.skeletons} accessible accessibilityLabel="Carregando agendamentos" role="status">
                    <ScheduleItemSkeleton />
                    <ScheduleItemSkeleton />
                </View>
            )}
            {data && !error && items.length === 0 && !refreshing && (
                <EmptyState
                    icon={CalendarX}
                    title="Nenhum agendamento neste dia"
                    text="Que tal marcar um horário?"
                    action={{ label: "Buscar serviços", onPress: () => router.navigate("/(tabs)/search") }}
                />
            )}
            {items.map((schedule) => (
                <ScheduleItem
                    key={schedule.id}
                    schedule={schedule}
                    onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: schedule.establishment.id } })}
                    onCancel={() => setToCancel(schedule)}
                    onRate={() => setToRate({ schedule, stars: schedule.stars ?? 0 })}
                />
            ))}
        </>
    );

    return (
        <View style={styles.screen}>
            {desktop ? (
                <ScrollView contentContainerStyle={styles.desktop}>
                    {title}
                    <View style={styles.panels}>
                        <View style={[styles.panel, styles.calendarPanel]}>{calendar}</View>
                        <View style={[styles.panel, styles.dayPanel]}>{dayPanel}</View>
                    </View>
                </ScrollView>
            ) : (
                <ScrollView contentContainerStyle={[styles.mobile, { paddingTop: insets.top + 12 }]}>
                    <View style={styles.calendar}>
                        {title}
                        {calendar}
                    </View>
                    <View style={[styles.sheet, { paddingBottom: insets.bottom + 120 }]}>{dayPanel}</View>
                </ScrollView>
            )}
            <Dialog
                visible={toCancel !== null}
                title="Cancelar agendamento?"
                text={toCancel ? describe(toCancel) : ""}
                detail="O horário ficará livre para outras pessoas."
                onClose={() => setToCancel(null)}
                actions={[
                    { label: "Cancelar agendamento", variant: "destructive", onPress: () => toCancel && cancel(toCancel.id) },
                    { label: "Manter", variant: "outline", onPress: () => setToCancel(null) },
                ]}
            />
            <Dialog
                visible={toRate !== null}
                title="Como foi o atendimento?"
                text={toRate ? describe(toRate.schedule) : ""}
                onClose={() => setToRate(null)}
                actions={[
                    { label: "Enviar avaliação", disabled: !toRate?.stars, onPress: () => toRate && rate(toRate.schedule.id, toRate.stars) },
                    { label: "Agora não", variant: "text", onPress: () => setToRate(null) },
                ]}
            >
                <StarRating value={toRate?.stars ?? 0} onChange={(stars) => toRate && setToRate({ ...toRate, stars })} />
            </Dialog>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.page["DEFAULT"],
    },
    desktop: {
        gap: 24,
        paddingVertical: 24,
        paddingHorizontal: 72,
    },
    panels: {
        flexDirection: "row",
        gap: 24,
    },
    panel: {
        minWidth: 0,
        minHeight: 528,
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
    calendarPanel: {
        flex: 746,
    },
    dayPanel: {
        flex: 526,
        gap: 16,
    },
    skeletons: {
        gap: 12,
    },
    mobile: {
        flexGrow: 1,
    },
    calendar: {
        paddingHorizontal: 24,
        paddingBottom: 12,
    },
    sheet: {
        flexGrow: 1,
        gap: 12,
        paddingTop: 16,
        paddingHorizontal: 24,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.sheet,
    },
});
