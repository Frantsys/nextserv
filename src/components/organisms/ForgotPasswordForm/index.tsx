import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyRound, LockIcon, MailIcon } from "@/icons";
import { request } from "@/services/api";
import { getTypedEmail, useAuthFlow } from "@/services/auth";
import { useSubmit } from "@/hooks/useSubmit";
import { Button } from "@/components/atoms/Button";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { CODE_LENGTH, MIN_PASSWORD, validateEmail, validateReset } from "@/utils/validation";

// a API envia no máximo um email por minuto para a mesma conta
const RESEND_MS = 60_000;

export function ForgotPasswordForm() {
    const { resetPassword } = useAuthFlow();
    const [email, setEmail] = useState(getTypedEmail);
    const [sent, setSent] = useState(false);
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const { errors, notice, sending, submit, clearError } = useSubmit("Não foi possível continuar");

    // pela hora e não por contagem: o app fica parado enquanto a pessoa abre o email
    const [resendAt, setResendAt] = useState(0);
    const [now, setNow] = useState(0);
    const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
    const waiting = wait > 0;

    useEffect(() => {
        if (!waiting) return;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [waiting]);

    const sendCode = () => submit(validateEmail(email), async () => {
        await request("/auth/password/forgot", { method: "POST", body: { email: email.trim() } });
        setSent(true);
        setNow(Date.now());
        setResendAt(Date.now() + RESEND_MS);
    });

    const save = () => submit(validateReset(code, password), () => resetPassword(email.trim(), code, password));

    function changeEmail() {
        setSent(false);
        setCode("");
    }

    if (!sent) {
        return (
            <>
                {notice && <Notice type="error" {...notice} />}
                <InputGroup
                    label="Email"
                    icon={MailIcon}
                    placeholder="nome@exemplo.com"
                    value={email}
                    onChangeText={(text) => { setEmail(text); clearError("email"); }}
                    error={errors.email}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    onSubmitEditing={sendCode}
                />
                <Button label={sending ? "Enviando..." : "Enviar código"} onPress={sendCode} loading={sending} />
            </>
        );
    }

    return (
        <>
            {notice && <Notice type="error" {...notice} />}
            <Notice type="info" message="Se houver uma conta com esse email, enviamos um código." detail={email.trim()} />
            <InputGroup
                label="Código"
                icon={KeyRound}
                placeholder={`${CODE_LENGTH} números`}
                value={code}
                // sem maxLength, que cortaria um código colado com espaços
                onChangeText={(text) => { setCode(text.replace(/\D/g, "").slice(0, CODE_LENGTH)); clearError("code"); }}
                error={errors.code}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                autoFocus
            />
            <InputGroup
                label="Nova senha"
                icon={LockIcon}
                placeholder="Sua nova senha"
                value={password}
                onChangeText={(text) => { setPassword(text); clearError("password"); }}
                error={errors.password}
                help={`Pelo menos ${MIN_PASSWORD} caracteres`}
                secureTextEntry
                autoComplete="new-password"
                onSubmitEditing={save}
            />
            <Button label={sending ? "Aguarde..." : "Salvar e entrar"} onPress={save} loading={sending} />
            <View style={styles.links}>
                <Button
                    variant="text"
                    label={waiting ? `Enviar outro código em ${wait} s` : "Enviar outro código"}
                    onPress={sendCode}
                    disabled={waiting || sending}
                />
                <Button variant="text" label="Trocar email" onPress={changeEmail} disabled={sending} />
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    links: {
        gap: 8,
    },
});
