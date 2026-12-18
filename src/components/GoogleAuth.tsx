
import React, { useEffect } from "react";
import { Pressable, Text, StyleSheet, Alert } from "react-native";

import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";

WebBrowser.maybeCompleteAuthSession();

interface GoogleUser {
  id: string;
  email: string;
  name?: string;
  picture?: string;
  email_verified?: boolean;
}

export default function GoogleAuth() {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [request, response, promptAsync] =
    Google.useIdTokenAuthRequest({
      clientId: clientId,
    });

  useEffect(() => {
    async function authenticate() {
      if (response?.type !== "success") return;

      const token = response.params?.id_token;

      if (!token) {
        Alert.alert("Erro", "Google não retornou o ID Token");
        return;
      }

      try {
        const result = await fetch(`${apiUrl}/auth/googletest`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            credential: token,
          }),
        });

        const data = await result.json();

        if (!result.ok) {
          throw new Error(data.error || "Falha na autenticação");
        }

        const user: GoogleUser = data.user;

        console.log("Usuário autenticado:", user);

        Alert.alert(
          "Login realizado!",
          `Bem-vindo, ${user.name || user.email}`
        );

      } catch (error) {
        console.error("Erro no login:", error);

        Alert.alert(
          "Erro",
          error instanceof Error ? error.message : "Erro desconhecido"
        );
      }
    }

    authenticate();
  }, [response, apiUrl]);

  return (
    <Pressable
      style={[styles.button, !request && styles.disabled]}
      disabled={!request}
      onPress={() => promptAsync()}
    >
      <Text style={styles.buttonText}>
        Entrar com Google
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#4285F4",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
