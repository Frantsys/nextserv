import { ReturnParams } from "@/services/auth";
import { Dialog } from "@/components/molecules/Dialog";
import { useRouter } from "expo-router";

type GuestDialogProps = {
    visible: boolean
    title: string
    text: string
    detail?: string
    /** Para onde voltar depois de entrar. */
    returnTo: ReturnParams
    onClose: () => void
}

/** Pede a conta quando um visitante tenta algo que precisa dela. */
export function GuestDialog({ returnTo, onClose, ...rest }: GuestDialogProps) {
    const router = useRouter();

    function go(pathname: "/login" | "/signup") {
        onClose();
        router.push({ pathname, params: returnTo });
    }

    return (
        <Dialog
            {...rest}
            onClose={onClose}
            actions={[
                { label: "Entrar", onPress: () => go("/login") },
                { label: "Cadastrar", variant: "outline", onPress: () => go("/signup") },
                { label: "Agora não", variant: "text", onPress: onClose },
            ]}
        />
    );
}
