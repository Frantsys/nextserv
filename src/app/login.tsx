import { useAuthFlow } from "@/auth";
import { LoginForm } from "@/components/organisms/LoginForm";
import { EntryLayout } from "@/components/templates/EntryLayout";

export default function Login() {
    const { back } = useAuthFlow();
    return (
        <EntryLayout title="Login" subtitle="Entre na sua conta e agende qualquer serviço de qualquer lugar." onBack={back}>
            <LoginForm />
        </EntryLayout>
    );
}
