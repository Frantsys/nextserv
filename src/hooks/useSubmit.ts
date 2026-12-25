import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { ApiError } from "@/services/api";

type Errors = Partial<Record<string, string>>;

/** Leva a pessoa ao primeiro campo com erro. As telas de trás continuam na página, escondidas. */
function focusFirstInvalid() {
    const field = [...document.querySelectorAll<HTMLElement>('[aria-invalid="true"]')].find((element) => element.getClientRects().length > 0);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
}

/** Envio de um formulário: um por vez, com os erros da API nos campos ou no aviso. O 409 vai para `conflictField`, se houver. */
export function useSubmit(offlineMessage: string, conflictField?: string) {
    const [errors, setErrors] = useState<Errors>({});
    const [notice, setNotice] = useState<{ message: string; detail?: string } | null>(null);
    const [sending, setSending] = useState(false);
    // o estado só muda na próxima renderização, tarde demais para barrar um segundo Enter
    const busy = useRef(false);
    // conta os envios recusados: só eles movem o foco, e não cada mudança nos erros
    const [refused, setRefused] = useState(0);

    useEffect(() => {
        if (refused === 0 || Platform.OS !== "web") return;
        // depois do blur que o react-native-web agenda quando o envio veio do Enter em um campo
        const timer = setTimeout(focusFirstInvalid);
        return () => clearTimeout(timer);
    }, [refused]);

    function refuse(found: Errors) {
        setErrors(found);
        setRefused((count) => count + 1);
    }

    const removeErrors = (matches: (field: string) => boolean) =>
        setErrors((old) => Object.fromEntries(Object.entries(old).filter(([field]) => !matches(field))));

    async function submit(found: Errors, send: () => Promise<void>) {
        if (busy.current) return;
        setErrors({});
        setNotice(null);
        if (Object.keys(found).length > 0) return refuse(found);

        busy.current = true;
        setSending(true);
        try {
            await send();
        } catch (error) {
            const { status, message, fields, retryAfter } = error as ApiError;
            if (status === 409 && conflictField) refuse({ [conflictField]: message });
            else if (status === 429) setNotice({ message: tooManyAttempts(retryAfter) });
            else if (status === 0) setNotice({ message: offlineMessage, detail: message });
            else if (Object.keys(fields).length > 0) refuse(fields);
            else setNotice({ message });
        }
        busy.current = false;
        setSending(false);
    }

    return {
        errors,
        notice,
        sending,
        submit,
        /** Quando a pessoa corrige o campo. */
        clearError: (field: string) => removeErrors((name) => name === field),
        /** Todos os campos que começam com `prefix`. */
        clearErrors: (prefix: string) => removeErrors((name) => name.startsWith(prefix)),
    };
}

function tooManyAttempts(seconds: number | null) {
    const wait = seconds ? `em ${seconds} ${seconds === 1 ? "segundo" : "segundos"}` : "mais tarde";
    return `Muitas tentativas. Tente de novo ${wait}.`;
}

console.assert(tooManyAttempts(1) === "Muitas tentativas. Tente de novo em 1 segundo.", "tooManyAttempts no singular");
console.assert(tooManyAttempts(null) === "Muitas tentativas. Tente de novo mais tarde.", "tooManyAttempts sem o tempo");
