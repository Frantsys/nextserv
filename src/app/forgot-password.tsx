import { useAuthFlow } from "@/auth";
import { ForgotPasswordForm } from "@/components/organisms/ForgotPasswordForm";
import { EntryLayout } from "@/components/templates/EntryLayout";

export default function ForgotPassword() {
    const { back } = useAuthFlow();
    return (
        <EntryLayout title="Criar nova senha" subtitle="Enviamos um código para o email da sua conta." onBack={back}>
            <ForgotPasswordForm />
        </EntryLayout>
    );
}
