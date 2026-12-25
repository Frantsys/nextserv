import { useState } from "react";
import { UserRound, MailIcon, LockIcon } from "lucide-react-native";
import { useAuthFlow } from "@/services/auth";
import { useSubmit } from "@/hooks/useSubmit";
import { Button } from "@/components/atoms/Button";
import { AuthAlternatives } from "@/components/organisms/AuthAlternatives";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { MIN_PASSWORD, validateSignUp } from "@/utils/validation";

export function SignUpForm() {
    const auth = useAuthFlow();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const { errors, notice, sending, submit } = useSubmit("Não foi possível cadastrar", "email");

    const signUp = () => submit(
        validateSignUp(username, email, password, confirm),
        () => auth.signUp(username.trim(), email.trim(), password),
    );

    return (
        <>
            {notice && <Notice type="error" {...notice} />}
            <InputGroup
                label="Nome de usuário"
                icon={UserRound}
                placeholder="Seu nome de usuário"
                value={username}
                onChangeText={setUsername}
                error={errors.username}
                autoCapitalize="none"
                autoComplete="username"
            />
            <InputGroup
                label="Email"
                icon={MailIcon}
                placeholder="nome@exemplo.com"
                value={email}
                onChangeText={setEmail}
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
                onChangeText={setPassword}
                error={errors.password}
                help={`Pelo menos ${MIN_PASSWORD} caracteres`}
                secureTextEntry
                autoComplete="new-password"
            />
            <InputGroup
                label="Confirmar senha"
                icon={LockIcon}
                placeholder="Repita a senha"
                value={confirm}
                onChangeText={setConfirm}
                error={errors.confirm}
                secureTextEntry
                autoComplete="new-password"
                onSubmitEditing={signUp}
            />
            <Button label={sending ? "Cadastrando..." : "Cadastrar"} onPress={signUp} disabled={sending} />
            <AuthAlternatives question="Já tem conta?" linkLabel="Entrar" onLink={() => auth.switchTo("/login")} />
        </>
    );
}
