import { useAuthFlow } from "@/services/auth";
import { ForgotPasswordForm } from "@/components/organisms/ForgotPasswordForm";
import { EntryLayout } from "@/components/templates/EntryLayout";

export function ForgotPasswordPage() {
    const { back } = useAuthFlow();
    return (
        <EntryLayout title="Criar nova senha" subtitle="Para confirmar que é você, usamos um código enviado por email." onBack={back}>
            <ForgotPasswordForm />
        </EntryLayout>
    );
}
