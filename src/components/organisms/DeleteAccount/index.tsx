import { useState } from "react";
import { LockIcon, MailIcon } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { Dialog } from "@/components/molecules/Dialog";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { useSubmit } from "@/hooks/useSubmit";
import { deleteAccount } from "@/services/account";
import { Account } from "@/types";

/** Explica o que some e pede a senha ou, de quem só entra com o Google, o email. */
export function DeleteAccount({ account, onDeleted }: { account: Account; onDeleted: () => void }) {
    const [asking, setAsking] = useState(false);
    const [typed, setTyped] = useState("");
    const { errors, notice, sending, submit, clearErrors } = useSubmit("Não foi possível excluir");
    const field = account.has_password ? "password" : "email";

    const confirm = () => submit(
        typed.trim() ? {} : { [field]: account.has_password ? "Informe a senha." : "Digite o email da sua conta." },
        async () => {
            await deleteAccount(account.has_password ? { password: typed } : { email: typed });
            setAsking(false);
            onDeleted();
        },
    );

    return (
        <>
            <Txt variant="h2" level={2}>Excluir conta</Txt>
            <Txt>Apagamos seus dados, sua família, seus favoritos e seus comentários, e cancelamos seus próximos horários.</Txt>
            <Txt>Se você tem locais, eles saem do ar e os clientes com horário marcado são avisados.</Txt>
            <Txt>As notas que você deu continuam na média dos locais, sem o seu nome.</Txt>
            <Button
                variant="destructive"
                label="Excluir conta"
                onPress={() => {
                    setTyped("");
                    clearErrors("");
                    setAsking(true);
                }}
            />
            <Dialog
                visible={asking}
                title="Excluir sua conta?"
                text="Isso não pode ser desfeito."
                onClose={() => setAsking(false)}
                actions={[
                    { label: "Excluir para sempre", variant: "destructive", loading: sending, onPress: confirm },
                    { label: "Manter a conta", variant: "outline", onPress: () => setAsking(false) },
                ]}
            >
                {notice && <Notice type="error" {...notice} />}
                <InputGroup
                    label={account.has_password ? "Sua senha" : "Seu email"}
                    icon={account.has_password ? LockIcon : MailIcon}
                    placeholder={account.has_password ? "Para confirmar que é você" : account.email}
                    secureTextEntry={account.has_password}
                    autoCapitalize="none"
                    autoComplete={account.has_password ? "current-password" : "off"}
                    value={typed}
                    onChangeText={(text) => { setTyped(text); clearErrors(""); }}
                    error={errors[field]}
                    onSubmitEditing={confirm}
                />
            </Dialog>
        </>
    );
}
