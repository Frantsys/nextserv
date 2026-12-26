import { useState } from "react";
import { MapPin, Phone, UserRound } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { useSubmit } from "@/hooks/useSubmit";
import { updateAccount } from "@/services/account";
import { Account } from "@/types";
import { formatPhone } from "@/utils/format";
import { validateProfile } from "@/utils/validation";

/** Nome, telefone e bairro. */
export function ProfileForm({ account, onSaved }: { account: Account; onSaved: () => void }) {
    const [username, setUsername] = useState(account.username);
    const [phone, setPhone] = useState(formatPhone(account.phone ?? ""));
    const [district, setDistrict] = useState(account.district ?? "");
    const { errors, notice, sending, submit, clearError } = useSubmit("Não foi possível salvar");

    const save = () => submit(validateProfile(username, phone), async () => {
        await updateAccount({ username: username.trim(), phone, district: district.trim() });
        onSaved();
    });

    return (
        <>
            {notice && <Notice type="error" {...notice} />}
            <InputGroup
                label="Nome"
                icon={UserRound}
                placeholder="Seu nome"
                autoComplete="name"
                maxLength={100}
                value={username}
                onChangeText={(text) => { setUsername(text); clearError("username"); }}
                error={errors.username}
            />
            <InputGroup
                label="Telefone (opcional)"
                icon={Phone}
                placeholder="(83) 99999-0000"
                help="O dono do local onde você agendar vê este número, para falar com você."
                keyboardType="phone-pad"
                autoComplete="tel"
                value={phone}
                onChangeText={(text) => { setPhone(formatPhone(text)); clearError("phone"); }}
                error={errors.phone}
            />
            <InputGroup
                label="Bairro (opcional)"
                icon={MapPin}
                placeholder="Seu bairro"
                help="Só você vê."
                maxLength={100}
                value={district}
                onChangeText={(text) => { setDistrict(text); clearError("district"); }}
                error={errors.district}
                onSubmitEditing={save}
            />
            <Button label={sending ? "Salvando..." : "Salvar"} loading={sending} onPress={save} />
        </>
    );
}
