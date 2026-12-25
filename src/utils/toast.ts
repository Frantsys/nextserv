import Toast from "react-native-toast-message";

export type ToastType = "success" | "error" | "info";

export function showToast(type: ToastType, message: string) {
    Toast.show({ type, text1: message });
}
