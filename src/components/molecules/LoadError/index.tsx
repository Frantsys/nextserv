import { EmptyState } from "@/components/molecules/EmptyState";
import { Notice } from "@/components/molecules/Notice";
import { CircleAlert, WifiOff } from "@/icons";

const TITLE = "Não foi possível carregar";

type LoadErrorProps = {
    error: { status: number; message: string }
    onRetry: () => void
    /** Em aviso, para quando ainda há o que mostrar na tela. */
    compact?: boolean
    level?: 1 | 2
}

export function LoadError({ error, onRetry, compact = false, level }: LoadErrorProps) {
    const action = { label: "Tentar de novo", onPress: onRetry };
    return compact
        ? <Notice type="error" message={TITLE} detail={error.message} action={action} />
        : <EmptyState icon={error.status === 0 ? WifiOff : CircleAlert} level={level} title={TITLE} text={error.message} action={action} />;
}
