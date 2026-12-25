import { useAuthFlow } from "@/services/auth";
import { LoginForm } from "@/components/organisms/LoginForm";
import { EntryLayout } from "@/components/templates/EntryLayout";

export function LoginPage() {
    const { back } = useAuthFlow();
    return (
        <EntryLayout title="Login" subtitle="Entre na sua conta e agende qualquer serviço de qualquer lugar." onBack={back}>
            <LoginForm />
        </EntryLayout>
    );
}
