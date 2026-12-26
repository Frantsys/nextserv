import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useRouter } from "expo-router";
import { CalendarX } from "@/icons";
import { Appear } from "@/components/atoms/Appear";
import { Txt } from "@/components/atoms/Txt";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Dialog } from "@/components/molecules/Dialog";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { ScheduleItem, ScheduleItemSkeleton } from "@/components/molecules/ScheduleItem";
import { StarRating } from "@/components/molecules/StarRating";
import { ApiError } from "@/services/api";
import { cancelSchedule, rateSchedule, useSchedules } from "@/services/schedules";
import { colors } from "@/theme";
import { Schedule } from "@/types";
import { toDay } from "@/utils/dates";
import { formatDay, formatTime, formatTimeRange } from "@/utils/format";
import { duration, stagger } from "@/utils/motion";
import { byStart, nextSchedule } from "@/utils/schedule";
import { showToast } from "@/utils/toast";

const describe = (schedule: Schedule) =>
    `${schedule.service.name}, ${schedule.establishment.displayName}. ${formatDay(schedule.day)}, ${formatTimeRange(schedule)}.`;

const MAX_COMMENT = 500;
const NO_ANSWER = "Sem resposta. Tente de novo em instantes.";
// o diálogo some em 250 ms na web e, até lá, puxa o foco de volta
const DIALOG_EXIT = 300;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fadeOut = { transitionProperty: "opacity", transitionDuration: duration.exit } as const;

type DayScheduleProps = {
    day: string
    /** A agenda inteira: a página também a usa para marcar os dias no calendário. */
    agenda: ReturnType<typeof useSchedules>
    onSelectDay: (day: string) => void
}

/** Os agendamentos do dia, com cancelar e avaliar. */
export function DaySchedule({ day, agenda: { data, error, refreshing, retry, change }, onSelectDay }: DayScheduleProps) {
    const router = useRouter();
    const [toCancel, setToCancel] = useState<Schedule | null>(null);
    // o item cancelado some antes de sair da lista
    const [leaving, setLeaving] = useState<string | null>(null);
    // 0 enquanto nenhuma estrela foi escolhida
    const [toRate, setToRate] = useState<{ schedule: Schedule; stars: number; comment: string } | null>(null);

    // o diálogo fica aberto até a resposta
    const [sending, setSending] = useState(false);
    // muda quando o botão com o foco some da tela: o título do dia o recebe
    const [titleFocus, setTitleFocus] = useState(0);

    const items = (data ?? []).filter((schedule) => schedule.day === day).sort(byStart);
    const next = nextSchedule(data ?? []);

    /** Fecha o diálogo ao terminar, antes de qualquer aviso, que ficaria atrás dele. Devolve o erro, se houver. */
    async function send(action: () => Promise<void>) {
        setSending(true);
        let failure: ApiError | null = null;
        try {
            await action();
        } catch (error) {
            failure = error as ApiError;
        }
        setSending(false);
        setToCancel(null);
        setToRate(null);
        return failure;
    }

    async function cancel(id: string) {
        const failure = await send(() => cancelSchedule(id));
        if (failure) {
            const { status, message } = failure;
            // no 401 a sessão já avisou que terminou
            if (status === 401) return;
            // pode ter sido cancelado: a nova busca mostra
            if (status === 0) {
                showToast("error", NO_ANSWER);
                return change((current) => current);
            }
            // já começou: a nova busca tira o botão
            if (status === 409) {
                showToast("error", message);
                return change((current) => current);
            }
            // 404: já foi cancelado, talvez em outro aparelho
            if (status !== 404) return showToast("error", "Não foi possível cancelar");
        }
        showToast("success", "Agendamento cancelado");
        await wait(DIALOG_EXIT);
        setLeaving(id);
        await wait(duration.exit);
        change((current) => current.filter((schedule) => schedule.id !== id));
        setTitleFocus((count) => count + 1);
    }

    async function rate(id: string, stars: number, comment: string) {
        const failure = await send(() => rateSchedule(id, stars, comment));
        if (failure) {
            const { status, message } = failure;
            if (status === 401) return;
            if (status !== 0 && status !== 404 && status !== 409) return showToast("error", "Não foi possível avaliar");
            // sem resposta, a nota pode ter sido salva; nos outros, a agenda mudou em outro aparelho
            showToast("error", status === 0 ? NO_ANSWER : message);
            return change((current) => current);
        }
        change((current) => current.map((schedule) => (schedule.id === id ? { ...schedule, stars, comment: comment.trim() || null } : schedule)));
        showToast("success", "Avaliação enviada");
    }

    return (
        <>
            <View accessibilityLiveRegion="polite">
                <Txt key={titleFocus} variant="h2" level={2} focusOnMount={titleFocus > 0}>{formatDay(day)}</Txt>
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
                    {...(next ? {
                        text: `Próximo agendamento: ${formatDay(next.day).toLowerCase()}, às ${formatTime(next.start_time)}.`,
                        action: {
                            label: "Ver próximo agendamento",
                            onPress: () => {
                                onSelectDay(next.day);
                                setTitleFocus((count) => count + 1);
                            },
                        },
                    } : day >= toDay(new Date()) && {
                        text: "Que tal marcar um horário?",
                        action: { label: "Explorar serviços", onPress: () => router.navigate("/(tabs)/search") },
                    })}
                />
            )}
            {items.map((schedule, index) => (
                <Appear key={schedule.id} delay={stagger(index)} reflow>
                    <Animated.View style={[fadeOut, schedule.id === leaving && styles.leaving]}>
                        <ScheduleItem
                            schedule={schedule}
                            onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: schedule.establishment.id } })}
                            onMove={() => router.push({
                                pathname: "/establishment/[id]",
                                params: { id: schedule.establishment.id, move: schedule.id },
                            })}
                            onCancel={() => setToCancel(schedule)}
                            onRate={() => setToRate({ schedule, stars: schedule.stars ?? 0, comment: schedule.comment ?? "" })}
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
                    { label: "Cancelar agendamento", variant: "destructive", loading: sending, onPress: () => toCancel && cancel(toCancel.id) },
                    { label: "Manter", variant: "outline", onPress: () => setToCancel(null) },
                ]}
            />
            <Dialog
                visible={toRate !== null}
                title="Como foi o atendimento?"
                text={toRate ? describe(toRate.schedule) : ""}
                onClose={() => setToRate(null)}
                actions={[
                    { label: "Enviar avaliação", disabled: !toRate?.stars, loading: sending, onPress: () => toRate && rate(toRate.schedule.id, toRate.stars, toRate.comment) },
                    { label: "Agora não", variant: "text", onPress: () => setToRate(null) },
                ]}
            >
                <StarRating value={toRate?.stars ?? 0} onChange={(stars) => toRate && !sending && setToRate({ ...toRate, stars })} />
                <InputGroup
                    label="Comentário (opcional)"
                    placeholder="O que você achou?"
                    help="Aparece na página do local, com o seu primeiro nome."
                    multiline
                    maxLength={MAX_COMMENT}
                    editable={!sending}
                    value={toRate?.comment ?? ""}
                    onChangeText={(comment) => toRate && setToRate({ ...toRate, comment })}
                />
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
