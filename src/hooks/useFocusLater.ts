import { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";

/** Devolve a ref de um botão e a função que o foca depois da próxima renderização, quando ele já pode ter voltado à tela. Só na web. */
export function useFocusLater() {
    const ref = useRef<View>(null);
    const [requests, setRequests] = useState(0);

    useEffect(() => {
        if (requests > 0 && Platform.OS === "web") ref.current?.focus();
    }, [requests]);

    return [ref, () => setRequests((count) => count + 1)] as const;
}
