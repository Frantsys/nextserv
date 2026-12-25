import { useAuthFlow, useAuthOptions } from "@/services/auth";
import { useSubmit } from "@/hooks/useSubmit";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { Notice } from "@/components/molecules/Notice";
import { GOOGLE_FAILED } from "@/services/google";
import { assets, colors } from "@/theme";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

type AuthAlternativesProps = {
    question: string
    linkLabel: string
    onLink: () => void
}

/** Divisor, Google e troca entre login e cadastro. */
export function AuthAlternatives({ question, linkLabel, onLink }: AuthAlternativesProps) {
    const { signInWithGoogle } = useAuthFlow();
    const options = useAuthOptions();
    const { notice, sending, submit } = useSubmit(GOOGLE_FAILED);

    return (
        <>
            {/* guarda o lugar até a API responder, para a tela não andar */}
            {!options && (
                <>
                    <View style={styles.dividerSpace} />
                    <View style={styles.buttonSpace} />
                </>
            )}
            {options?.google && (
                <>
                    <View style={styles.divider}>
                        <View style={styles.line} />
                        <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>ou</Txt>
                        <View style={styles.line} />
                    </View>
                    {notice && <Notice type="error" {...notice} />}
                    <Button
                        variant="outline"
                        label={sending ? "Entrando..." : "Entrar com o Google"}
                        icon={<Image source={assets.google} style={styles.google} />}
                        disabled={sending}
                        onPress={() => submit({}, signInWithGoogle)}
                    />
                </>
            )}
            <Txt style={styles.question}>
                {question}{" "}
                <Txt variant="button" color={colors.primary["DEFAULT"]} style={styles.link} accessibilityRole="link" onPress={onLink}>
                    {linkLabel}
                </Txt>
            </Txt>
        </>
    );
}

const styles = StyleSheet.create({
    divider: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    line: {
        flex: 1,
        height: 1,
        backgroundColor: colors.border["80"],
    },
    // as alturas do divisor e do botão
    dividerSpace: {
        height: 20,
    },
    buttonSpace: {
        height: 48,
    },
    google: {
        width: 20,
        height: 20,
    },
    question: {
        textAlign: "center",
    },
    link: {
        textDecorationLine: "underline",
    },
});
