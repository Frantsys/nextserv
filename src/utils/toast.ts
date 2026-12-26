import Toast from "react-native-toast-message";

export const NO_ANSWER = "Sem resposta. Tente de novo em instantes.";

export type ToastType = "success" | "error" | "info";

export function showToast(type: ToastType, message: string) {
    Toast.show({ type, text1: message });
}
