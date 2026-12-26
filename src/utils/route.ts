import { Linking } from "react-native";
import { showToast } from "@/utils/toast";

/** Abre a rota no aplicativo de mapas, se houver, ou no navegador. O destino é "latitude,longitude" ou um endereço. */
export const openRoute = (destination: string) =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`)
        .catch(() => showToast("error", "Não foi possível abrir a rota."));

export const openPhone = (phone: string) =>
    Linking.openURL(`tel:${phone}`).catch(() => showToast("error", "Não foi possível abrir o telefone."));

export const openWhatsApp = (phone: string) =>
    Linking.openURL(`https://wa.me/55${phone}`).catch(() => showToast("error", "Não foi possível abrir o WhatsApp."));
