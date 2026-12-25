import { ApiError } from "@/api";
import { EmptyState } from "@/components/molecules/EmptyState";
import { Notice } from "@/components/molecules/Notice";
import { WifiOff } from "lucide-react-native";

const TITLE = "Não foi possível buscar";

type LoadErrorProps = {
    error: ApiError
    onRetry: () => void
    /** Em aviso, para quando ainda há o que mostrar na tela. */
    compact?: boolean
    level?: 1 | 2
}

export function LoadError({ error, onRetry, compact = false, level }: LoadErrorProps) {
    const action = { label: "Tentar de novo", onPress: onRetry };
    return compact
        ? <Notice type="error" message={TITLE} detail={error.message} action={action} />
        : <EmptyState icon={WifiOff} level={level} title={TITLE} text={error.message} action={action} />;
}
