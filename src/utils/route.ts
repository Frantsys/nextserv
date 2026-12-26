import { Linking } from "react-native";
import { EstablishmentSearchResultDto } from "@/types";
import { showToast } from "@/utils/toast";

/** Abre a rota no aplicativo de mapas, se houver, ou no navegador. */
export const openRoute = ({ latitude, longitude }: Pick<EstablishmentSearchResultDto, "latitude" | "longitude">) =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`)
        .catch(() => showToast("error", "Não foi possível abrir a rota."));

export const openPhone = (phone: string) =>
    Linking.openURL(`tel:${phone}`).catch(() => showToast("error", "Não foi possível abrir o telefone."));
