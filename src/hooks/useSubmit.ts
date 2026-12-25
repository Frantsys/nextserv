import { useRef, useState } from "react";
import { ApiError } from "@/services/api";

type Errors = Partial<Record<string, string>>;

/** Envio de um formulário: um por vez, com os erros da API nos campos ou no aviso. O 409 vai para `conflictField`, se houver. */
export function useSubmit(offlineMessage: string, conflictField?: string) {
    const [errors, setErrors] = useState<Errors>({});
    const [notice, setNotice] = useState<{ message: string; detail?: string } | null>(null);
    const [sending, setSending] = useState(false);
    // o estado só muda na próxima renderização, tarde demais para barrar um segundo Enter
    const busy = useRef(false);

    async function submit(found: Errors, send: () => Promise<void>) {
        if (busy.current) return;
        setErrors(found);
        setNotice(null);
        if (Object.keys(found).length > 0) return;

        busy.current = true;
        setSending(true);
        try {
            await send();
        } catch (error) {
            const { status, message, fields, retryAfter } = error as ApiError;
            if (status === 409 && conflictField) setErrors({ [conflictField]: message });
            else if (status === 429) setNotice({ message: tooManyAttempts(retryAfter) });
            else if (status === 0) setNotice({ message: offlineMessage, detail: message });
            else if (Object.keys(fields).length > 0) setErrors(fields);
            else setNotice({ message });
        }
        busy.current = false;
        setSending(false);
    }

    return { errors, notice, sending, submit, clearErrors: () => setErrors({}) };
}

function tooManyAttempts(seconds: number | null) {
    const wait = seconds ? `em ${seconds} ${seconds === 1 ? "segundo" : "segundos"}` : "mais tarde";
    return `Muitas tentativas. Tente de novo ${wait}.`;
}

console.assert(tooManyAttempts(1) === "Muitas tentativas. Tente de novo em 1 segundo.", "tooManyAttempts no singular");
console.assert(tooManyAttempts(null) === "Muitas tentativas. Tente de novo mais tarde.", "tooManyAttempts sem o tempo");
