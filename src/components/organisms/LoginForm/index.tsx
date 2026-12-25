import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LockIcon, MailIcon } from "@/icons";
import { useAuthFlow, useAuthOptions } from "@/services/auth";
import { useSubmit } from "@/hooks/useSubmit";
import { Button } from "@/components/atoms/Button";
import { AuthAlternatives } from "@/components/organisms/AuthAlternatives";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { validateLogin } from "@/utils/validation";

export function LoginForm() {
    const auth = useAuthFlow();
    const options = useAuthOptions();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const { errors, notice, sending, submit, clearError } = useSubmit("Não foi possível entrar");

    const signIn = () => submit(validateLogin(email, password), () => auth.signIn(email.trim(), password));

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
            />
            <InputGroup
                label="Senha"
                icon={LockIcon}
                placeholder="Sua senha"
                value={password}
                onChangeText={(text) => { setPassword(text); clearError("password"); }}
                error={errors.password}
                secureTextEntry
                autoComplete="password"
                onSubmitEditing={signIn}
            />
            {/* guarda o lugar até a API responder, para a tela não andar */}
            {!options && <View style={styles.forgotSpace} />}
            {options?.password_recovery && (
                <Button variant="text" label="Esqueceu a senha?" onPress={() => auth.recoverPassword(email)} style={styles.forgot} />
            )}
            <Button label={sending ? "Entrando..." : "Entrar"} onPress={signIn} loading={sending} />
            <AuthAlternatives question="Ainda não tem conta?" linkLabel="Cadastrar" onLink={() => auth.switchTo("/signup")} />
            <Button variant="text" label="Entrar como visitante" onPress={auth.enterAsGuest} style={styles.guest} />
        </>
    );
}

const styles = StyleSheet.create({
    // o texto termina na margem do campo e o fundo do hover sai para fora
    forgot: {
        alignSelf: "flex-end",
        height: 44,
        paddingHorizontal: 11,
        marginRight: -12,
        marginVertical: -12,
    },
    forgotSpace: {
        height: 20,
    },
    guest: {
        alignSelf: "center",
        marginTop: -8,
    },
});
