import { Alert, Platform } from "react-native";

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Label for the confirming button (native only; the browser dialog uses OK). */
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

/**
 * Yes/no confirmation that works on every platform. Resolves true when confirmed.
 * Native shows an Alert. On web, react-native-web's Alert.alert ignores buttons,
 * so the browser's confirm() is used instead.
 */
export function confirm({ title, message, confirmText = "OK", cancelText = "Cancel", destructive }: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: "cancel", onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
