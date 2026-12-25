import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useRouter } from "expo-router";
import { CalendarX } from "lucide-react-native";
import { Appear } from "@/components/atoms/Appear";
import { Txt } from "@/components/atoms/Txt";
import { Dialog } from "@/components/molecules/Dialog";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { ScheduleItem, ScheduleItemSkeleton } from "@/components/molecules/ScheduleItem";
import { StarRating } from "@/components/molecules/StarRating";
import { ApiError } from "@/services/api";
import { cancelSchedule, rateSchedule, useSchedules } from "@/services/schedules";
import { colors } from "@/theme";
import { Schedule } from "@/types";
import { formatDay, formatTime, formatTimeRange } from "@/utils/format";
import { duration, stagger } from "@/utils/motion";
import { showToast } from "@/utils/toast";

const describe = (schedule: Schedule) =>
    `${schedule.service.name}, ${schedule.establishment.displayName}. ${formatDay(schedule.day)}, ${formatTimeRange(schedule)}.`;

const fadeOut = { transitionProperty: "opacity", transitionDuration: duration.exit } as const;

type DayScheduleProps = {
    day: string
    /** A agenda inteira: a página também a usa para marcar os dias no calendário. */
    agenda: ReturnType<typeof useSchedules>
}

/** Os agendamentos do dia, com cancelar e avaliar. */
export function DaySchedule({ day, agenda: { data, error, refreshing, retry, change } }: DayScheduleProps) {
    const router = useRouter();
    const [toCancel, setToCancel] = useState<Schedule | null>(null);
    // o item cancelado some antes de sair da lista
    const [leaving, setLeaving] = useState<string | null>(null);
    // 0 enquanto nenhuma estrela foi escolhida
    const [toRate, setToRate] = useState<{ schedule: Schedule; stars: number } | null>(null);

    const items = (data ?? []).filter((schedule) => schedule.day === day)
        .sort((a, b) => formatTime(a.start_time).localeCompare(formatTime(b.start_time)));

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
        setLeaving(id);
        await new Promise((resolve) => setTimeout(resolve, duration.exit));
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

    return (
        <>
            <View accessibilityLiveRegion="polite">
                <Txt variant="h2" level={2}>{formatDay(day)}</Txt>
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
            {items.map((schedule, index) => (
                <Appear key={schedule.id} delay={stagger(index)} reflow>
                    <Animated.View style={[fadeOut, schedule.id === leaving && styles.leaving]}>
                        <ScheduleItem
                            schedule={schedule}
                            onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: schedule.establishment.id } })}
                            onCancel={() => setToCancel(schedule)}
                            onRate={() => setToRate({ schedule, stars: schedule.stars ?? 0 })}
                        />
                    </Animated.View>
                </Appear>
            ))}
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
        </>
    );
}

const styles = StyleSheet.create({
    leaving: {
        opacity: 0,
    },
    skeletons: {
        gap: 12,
    },
});
