import { Alert, Platform } from "react-native";

export type FailureAction = "retry" | "discard" | "cancel";

export const askFailureAction = (
  title: string,
  message: string,
  discardText: string
): Promise<FailureAction> =>
  new Promise((resolve) => {
    if (Platform.OS === "web") {
      const retry = window.confirm(
        `${title}\n\n${message}\n\nOK = tentar novamente\nCancelar = outras opções`
      );
      if (retry) return resolve("retry");

      const discard = window.confirm(
        `${discardText}?\n\nOK = sim, remover e publicar\nCancelar = voltar e editar`
      );
      return resolve(discard ? "discard" : "cancel");
    }

    Alert.alert(
      title,
      message,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve("cancel") },
        { text: discardText, style: "destructive", onPress: () => resolve("discard") },
        { text: "Tentar novamente", onPress: () => resolve("retry") },
      ],
      { cancelable: true, onDismiss: () => resolve("cancel") }
    );
  });