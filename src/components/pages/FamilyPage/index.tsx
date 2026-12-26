import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { UsersRound } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { PersonItem } from "@/components/molecules/PersonItem";
import { PersonDialog } from "@/components/organisms/PersonDialog";
import { AccountLayout } from "@/components/templates/AccountLayout";
import { usePeople } from "@/services/account";
import { colors } from "@/theme";
import { Person } from "@/types";
import { showToast } from "@/utils/toast";

const MAX_PEOPLE = 10;

/** As pessoas para quem a conta também agenda. */
export function FamilyPage() {
    const { data: people, error, retry, change } = usePeople();
    // `opened` limpa o formulário a cada abertura
    const [dialog, setDialog] = useState<{ visible: boolean; person: Person | null; opened: number }>({ visible: false, person: null, opened: 0 });
    const open = (person: Person | null) => setDialog({ visible: true, person, opened: dialog.opened + 1 });
    const close = () => setDialog({ ...dialog, visible: false });

    function saved(person: Person) {
        close();
        change((current) => [...current.filter(({ id }) => id !== person.id), person].sort((a, b) => a.name.localeCompare(b.name)));
        showToast("success", dialog.person ? "Alterações salvas" : "Pessoa adicionada");
    }

    function removed(removedId: string) {
        close();
        change((current) => current.filter(({ id }) => id !== removedId));
        showToast("success", "Pessoa retirada");
    }

    return (
        <AccountLayout title="Família">
            {error && <LoadError error={error} onRetry={retry} compact={!!people?.length} />}
            {!people && !error && (
                <View style={styles.list} accessible accessibilityLabel="Carregando família" role="status">
                    <Skeleton width="100%" height={48} radius={12} />
                    <Skeleton width="100%" height={48} radius={12} />
                </View>
            )}
            {people?.length === 0 && !error && (
                <EmptyState
                    icon={UsersRound}
                    title="Agende também para a família"
                    text="Cadastre filhos, pais ou quem você acompanha. Cada pessoa tem os próprios horários."
                    action={{ label: "Adicionar pessoa", onPress: () => open(null) }}
                />
            )}
            {!!people?.length && (
                <>
                    <View style={styles.list}>
                        {people.map((person) => <PersonItem key={person.id} person={person} onEdit={() => open(person)} />)}
                    </View>
                    {people.length < MAX_PEOPLE
                        ? <Button label="Adicionar pessoa" onPress={() => open(null)} />
                        : <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>Você chegou ao limite de {MAX_PEOPLE} pessoas.</Txt>}
                </>
            )}
            <PersonDialog key={dialog.opened} visible={dialog.visible} person={dialog.person} onClose={close} onSaved={saved} onRemoved={removed} />
        </AccountLayout>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 16,
    },
});
