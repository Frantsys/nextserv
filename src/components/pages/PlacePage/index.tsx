import { useEffect, useRef, useState } from "react";
import { Redirect, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SearchX } from "@/icons";
import { Divider } from "@/components/atoms/Divider";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Dialog } from "@/components/molecules/Dialog";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { GuestDialog } from "@/components/organisms/GuestDialog";
import { PlaceForm } from "@/components/organisms/PlaceForm";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { ApiError } from "@/services/api";
import { savePlace, usePlace } from "@/services/places";
import { useSessionLoaded, useSignedIn } from "@/services/session";
import { Place } from "@/types";
import { emptyPlace, toPlaceForm } from "@/utils/placeForm";
import { showToast } from "@/utils/toast";

export const NewPlacePage = () => <PlacePage title="Cadastrar local" />;

export function EditPlacePage() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return <PlacePage title="Editar local" id={id} />;
}

/** Sem `id`, cadastra; com `id`, edita. */
function PlacePage({ title, id }: { title: string; id?: string }) {
    const router = useRouter();
    const navigation = useNavigation();
    const sessionLoaded = useSessionLoaded();
    const signedIn = useSignedIn();
    const [dirty, setDirty] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [askLeave, setAskLeave] = useState(false);
    const [askLogin, setAskLogin] = useState(false);
    // a saída que o formulário barrou: o botão da tela, o voltar do aparelho ou o menu
    const blocked = useRef<Parameters<typeof navigation.dispatch>[0] | null>(null);

    const back = () => (router.canGoBack() ? router.back() : router.replace("/places"));

    useLeaveGuard(dirty && !leaving, (action) => {
        blocked.current = action;
        setAskLeave(true);
    });

    // em um efeito, porque a trava acima só cai depois da renderização
    useEffect(() => {
        if (!leaving) return;
        if (blocked.current) navigation.dispatch(blocked.current);
        else back();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leaving]);

    async function save(place: Omit<Place, "id" | "slug">) {
        try {
            await savePlace(place, id);
        } catch (failure) {
            const { status } = failure as ApiError;
            // a sessão terminou: o formulário continua aqui enquanto a pessoa entra de novo
            if (status === 401) return setAskLogin(true);
            // tentar de novo às cegas criaria um local repetido
            if (status === 0 && !id) throw new ApiError(0, "O local pode ter sido salvo. Veja em Meus locais antes de tentar de novo.");
            throw failure;
        }
        showToast("success", id ? "Local atualizado" : "Local cadastrado");
        blocked.current = null;
        // sem efeito se a pessoa já saiu desta tela
        setLeaving(true);
    }

    if (sessionLoaded && !signedIn && !dirty) return <Redirect href={{ pathname: "/login", params: { next: "places" } }} />;

    const form = { onSubmit: save, onDirty: () => setDirty(true) };

    return (
        <PanelLayout title={title} wide backOnDesktop onBack={back}>
            {id ? <EditForm id={id} onLeave={back} {...form} /> : <NewForm {...form} />}
            <Dialog
                visible={askLeave}
                title="Sair sem salvar?"
                text="O que você preencheu será perdido."
                onClose={() => setAskLeave(false)}
                actions={[
                    { label: "Sair sem salvar", variant: "destructive", onPress: () => { setAskLeave(false); setLeaving(true); } },
                    { label: "Continuar preenchendo", variant: "outline", onPress: () => setAskLeave(false) },
                ]}
            />
            <GuestDialog
                visible={askLogin}
                title="Entre de novo para salvar"
                text="Sua sessão terminou. O que você preencheu continua aqui."
                returnTo={{ next: "back" }}
                onClose={() => setAskLogin(false)}
            />
        </PanelLayout>
    );
}

type FormProps = { onSubmit: (place: Omit<Place, "id" | "slug">) => Promise<void>; onDirty: () => void };

function NewForm(props: FormProps) {
    const [initial] = useState(emptyPlace);
    return <PlaceForm initial={initial} submitLabel="Cadastrar local" offlineMessage="Sem resposta do servidor" {...props} />;
}

function EditForm({ id, onLeave, ...props }: FormProps & { id: string; onLeave: () => void }) {
    const { data, error, retry } = usePlace(id);
    // 400 é um id malformado, vindo de um link
    if (!data && (error?.status === 404 || error?.status === 400)) {
        return (
            <EmptyState
                icon={SearchX}
                title="Local não encontrado"
                text="Ele não existe ou é de outra conta."
                action={{ label: "Voltar", onPress: onLeave }}
            />
        );
    }
    if (!data) return error ? <LoadError error={error} onRetry={retry} /> : <FormSkeleton />;
    return <PlaceForm key={id} initial={toPlaceForm(data)} submitLabel="Salvar alterações" offlineMessage="Não foi possível salvar" {...props} />;
}

const FieldSkeleton = () => (
    <View style={styles.field}>
        <Skeleton width={96} height={20} />
        <Skeleton width="100%" height={48} radius={32} />
    </View>
);

/** O começo do formulário: "Sobre o local" e "Endereço". */
const FormSkeleton = () => (
    <View style={styles.sections} accessible accessibilityLabel="Carregando local" role="status">
        <View style={styles.section}>
            <Skeleton width={144} height={28} />
            <FieldSkeleton />
            <FieldSkeleton />
        </View>
        <Divider />
        <View style={styles.section}>
            <Skeleton width={112} height={28} />
            <View style={styles.row}>
                <View style={styles.fill}><FieldSkeleton /></View>
                <View style={styles.fill}><FieldSkeleton /></View>
            </View>
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
        </View>
    </View>
);

const styles = StyleSheet.create({
    sections: {
        gap: 24,
    },
    section: {
        gap: 16,
    },
    field: {
        gap: 6,
    },
    row: {
        flexDirection: "row",
        gap: 12,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
});
