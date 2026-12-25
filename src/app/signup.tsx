import { useAuthFlow } from "@/auth";
import { SignUpForm } from "@/components/organisms/SignUpForm";
import { EntryLayout } from "@/components/templates/EntryLayout";

export default function SignUp() {
    const { back } = useAuthFlow();
    return (
        <EntryLayout compact title="Cadastrar" subtitle="Crie sua conta e agende qualquer serviço de qualquer lugar." onBack={back}>
            <SignUpForm />
        </EntryLayout>
    );
}
