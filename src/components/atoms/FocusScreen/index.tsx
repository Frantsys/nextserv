import { useIsFocused } from "expo-router";
import { ReactNode, useEffect, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";

/** Na web, a aba fora da vista continua na página, atrás da atual: aqui ela sai do Tab e do leitor de tela. */
export function FocusScreen({ children }: { children: ReactNode }) {
    const focused = useIsFocused();
    const view = useRef<View>(null);

    useEffect(() => {
        if (Platform.OS === "web" && view.current) (view.current as unknown as HTMLElement).inert = !focused;
    }, [focused]);

    return <View ref={view} style={styles.fill}>{children}</View>;
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
});
