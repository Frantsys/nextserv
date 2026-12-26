import { useState } from "react";
import { Dialog } from "@/components/molecules/Dialog";
import { InputGroup } from "@/components/molecules/InputGroup";
import { StarRating } from "@/components/molecules/StarRating";
import { ApiError } from "@/services/api";
import { rateSchedule, useSchedules } from "@/services/schedules";
import { Schedule } from "@/types";
import { describeSchedule } from "@/utils/schedule";
import { NO_ANSWER, showToast } from "@/utils/toast";

const MAX_COMMENT = 500;

type RatingDialogProps = {
    /** Nulo fecha o diálogo. */
    schedule: Schedule | null
    /** Da lista onde o agendamento está. */
    change: ReturnType<typeof useSchedules>["change"]
    onClose: () => void
}

/** Nota e comentário sobre um atendimento feito. */
export function RatingDialog({ schedule, change, onClose }: RatingDialogProps) {
    const [draft, setDraft] = useState<{ id: string; stars: number; comment: string } | null>(null);
    const [sending, setSending] = useState(false);
    // 0 enquanto nenhuma estrela foi escolhida
    const { stars, comment } = schedule && draft?.id === schedule.id ? draft : { stars: schedule?.stars ?? 0, comment: schedule?.comment ?? "" };
    const edit = (changes: { stars?: number; comment?: string }) => schedule && !sending && setDraft({ id: schedule.id, stars, comment, ...changes });

    async function rate() {
        if (!schedule || sending) return;
        const { id } = schedule;
        setSending(true);
        let failure: ApiError | null = null;
        try {
            await rateSchedule(id, stars, comment);
        } catch (error) {
            failure = error as ApiError;
        }
        setSending(false);
        // fecha antes de qualquer aviso, que ficaria atrás do diálogo
        onClose();
        if (failure) {
            const { status, message } = failure;
            // no 401 a sessão já avisou que terminou
            if (status === 401) return;
            if (status !== 0 && status !== 404 && status !== 409) return showToast("error", "Não foi possível avaliar");
            // sem resposta, a nota pode ter sido salva; nos outros, a agenda mudou em outro aparelho
            showToast("error", status === 0 ? NO_ANSWER : message);
            return change((current) => current);
        }
        setDraft(null);
        change((current) => current.map((other) => (other.id === id ? { ...other, stars, comment: comment.trim() || null } : other)));
        showToast("success", "Avaliação enviada");
    }

    return (
        <Dialog
            visible={schedule !== null}
            title="Como foi o atendimento?"
            text={schedule ? describeSchedule(schedule) : ""}
            onClose={onClose}
            actions={[
                { label: "Enviar avaliação", disabled: !stars, loading: sending, onPress: rate },
                { label: "Agora não", variant: "text", onPress: onClose },
            ]}
        >
            <StarRating value={stars} onChange={(value) => edit({ stars: value })} />
            <InputGroup
                label="Comentário (opcional)"
                placeholder="O que você achou?"
                help="Aparece na página do local, com o seu primeiro nome."
                multiline
                maxLength={MAX_COMMENT}
                editable={!sending}
                value={comment}
                onChangeText={(text) => edit({ comment: text })}
            />
        </Dialog>
    );
}
