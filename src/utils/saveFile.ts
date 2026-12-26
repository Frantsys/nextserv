import { Platform, Share } from "react-native";

/** Na web, baixa o arquivo; no celular, abre o compartilhamento com o texto. */
// shortcut: no Android, o compartilhamento falha com textos de cerca de 1 MB; usar expo-file-system e expo-sharing se alguém chegar lá
export async function saveFile(name: string, text: string) {
    if (Platform.OS !== "web") {
        await Share.share({ title: name, message: text });
        return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
}
