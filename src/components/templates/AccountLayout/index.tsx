import { ReactNode } from "react";
import { Redirect, useRouter } from "expo-router";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { useSessionLoaded, useSignedIn } from "@/services/session";

type AccountLayoutProps = {
    title: string
    /** A conta foi excluída e a tela está saindo: sem isso, iria para o login. */
    leaving?: boolean
    children: ReactNode
}

/** Uma seção da Conta, só para quem entrou. */
export function AccountLayout({ title, leaving = false, children }: AccountLayoutProps) {
    const router = useRouter();
    const sessionLoaded = useSessionLoaded();
    const signedIn = useSignedIn();
    if (sessionLoaded && !signedIn && !leaving) return <Redirect href={{ pathname: "/login", params: { next: "account" } }} />;
    return (
        <PanelLayout title={title} backOnDesktop onBack={() => (router.canGoBack() ? router.back() : router.replace("/account"))}>
            {children}
        </PanelLayout>
    );
}
