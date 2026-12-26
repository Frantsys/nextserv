import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Chip } from "@/components/atoms/Chip";
import { Txt } from "@/components/atoms/Txt";
import { Dialog } from "@/components/molecules/Dialog";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { useSubmit } from "@/hooks/useSubmit";
import { deletePerson, savePerson } from "@/services/account";
import { colors } from "@/theme";
import { Person, Relationship } from "@/types";
import { RELATIONSHIPS } from "@/utils/relationship";

type PersonDialogProps = {
    visible: boolean
    /** Nulo cadastra. */
    person: Person | null
    onClose: () => void
    onSaved: (person: Person) => void
    onRemoved: (id: string) => void
}

/** Cadastro de alguém da família. Quem usa troca a `key` a cada abertura. */
export function PersonDialog({ visible, person, onClose, onSaved, onRemoved }: PersonDialogProps) {
    const [name, setName] = useState(person?.name ?? "");
    const [relationship, setRelationship] = useState<Relationship>(person?.relationship ?? "child");
    const [removing, setRemoving] = useState(false);
    const { errors, notice, sending, submit, clearError } = useSubmit("Não foi possível salvar");

    const save = () => submit(name.trim() ? {} : { name: "Informe o nome." }, async () => {
        setRemoving(false);
        onSaved(await savePerson(person?.id ?? null, { name: name.trim(), relationship }));
    });

    const remove = () => person && submit({}, async () => {
        setRemoving(true);
        await deletePerson(person.id);
        onRemoved(person.id);
    });

    return (
        <Dialog
            visible={visible}
            title={person ? "Editar pessoa" : "Adicionar pessoa"}
            text={person ? "O que já foi marcado para esta pessoa não muda." : "Ao agendar, você escolhe para quem é. O local vê o nome."}
            onClose={onClose}
            actions={[
                { label: "Salvar", loading: sending && !removing, onPress: save },
                ...(person ? [{ label: "Tirar da família", variant: "destructiveText" as const, loading: sending && removing, onPress: remove }] : []),
                { label: "Cancelar", variant: "outline", onPress: onClose },
            ]}
        >
            {notice && <Notice type="error" {...notice} />}
            <InputGroup
                label="Nome"
                placeholder="Nome da pessoa"
                maxLength={100}
                value={name}
                onChangeText={(text) => { setName(text); clearError("name"); }}
                error={errors.name}
            />
            <View style={styles.options}>
                <Txt variant="label" style={styles.label}>Parentesco</Txt>
                {(Object.keys(RELATIONSHIPS) as Relationship[]).map((option) => (
                    <Chip
                        key={option}
                        selected={option === relationship}
                        onPress={() => setRelationship(option)}
                        accessibilityLabel={RELATIONSHIPS[option]}
                        style={styles.option}
                    >
                        <Txt variant="label" color={option === relationship ? colors.white["DEFAULT"] : undefined}>{RELATIONSHIPS[option]}</Txt>
                    </Chip>
                ))}
            </View>
        </Dialog>
    );
}

const styles = StyleSheet.create({
    options: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    label: {
        width: "100%",
    },
    option: {
        height: 44,
        paddingHorizontal: 16,
        borderRadius: 24,
    },
});
