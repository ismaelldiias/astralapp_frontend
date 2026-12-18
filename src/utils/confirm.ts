import { Alert, Platform } from "react-native";

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  destructive?: boolean;
  onConfirm: () => void;
};

/**
 * Confirmação que funciona em todas as plataformas.
 * No react-native-web, Alert.alert com botões não faz nada,
 * então na web usamos window.confirm.
 */
export function confirmAction({
  title,
  message,
  confirmText = "Confirmar",
  destructive = true,
  onConfirm,
}: ConfirmOptions) {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: "Cancelar", style: "cancel" },
    {
      text: confirmText,
      style: destructive ? "destructive" : "default",
      onPress: onConfirm,
    },
  ]);
}
