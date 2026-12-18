import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Animated,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Text,
  Platform,
  useWindowDimensions,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useUser } from "../contexts/UserContext";
import { useChart } from "../contexts/ChartContext";
import { setToken } from "../../src/utils/tokenStorage";
import { mapToAstroMap } from "../../src/utils/charMapper";

import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";

WebBrowser.maybeCompleteAuthSession();

// Envia a credencial para o backend.
async function login(credential: string) {
  try {
    const response = await fetch(
      `${process.env.EXPO_PUBLIC_API_URL}/auth/google`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Erro no backend:", data);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Erro na requisição:", error);
    return null;
  }
}

type UserType = "Comum" | "Astrólogo" | "Admin";

type Planet = {
  orbitRatio: number;
  size: number;
  color: string;
  duration: number;
};

type StarData = {
  x: number;
  y: number;
  size: number;
  duration: number;
};

type StarProps = StarData;
type OrbitPlanetProps = {
  orbitSize: number;
  size: number;
  color: string;
  duration: number;
};

// Ícones dos perfis de teste.
const USER_ICONS: Record<
  UserType,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  Comum: "account",
  Astrólogo: "telescope",
  Admin: "shield-account",
};

const TEST_USERS: {
  type: UserType;
  label: string;
  credential: string;
}[] = [
  { type: "Comum", label: "Usuário Teste", credential: "test_user" },
  {
    type: "Astrólogo",
    label: "Astrólogo Teste",
    credential: "test_astrologer",
  },
  { type: "Admin", label: "Admin Teste", credential: "test_admin" },
];

// A proporção preserva os tamanhos relativos das órbitas originais.
const planets: Planet[] = [
  { orbitRatio: 120 / 330, size: 14, color: "#FF6B6B", duration: 4000 },
  { orbitRatio: 190 / 330, size: 18, color: "#4ECDC4", duration: 7000 },
  { orbitRatio: 260 / 330, size: 22, color: "#FFD93D", duration: 10000 },
  { orbitRatio: 1, size: 26, color: "#6C5CE7", duration: 14000 },
];

const Star: React.FC<StarProps> = ({ x, y, size, duration }) => {
  const opacity = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.2,
          duration,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [duration, opacity]);

  return (
    <Animated.View
      style={[
        styles.star,
        {
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity,
        },
      ]}
    />
  );
};

const OrbitPlanet: React.FC<OrbitPlanetProps> = ({
  orbitSize,
  size,
  color,
  duration,
}) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      })
    );

    animation.start();
    return () => animation.stop();
  }, [duration, rotateAnim]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View
      style={[
        styles.orbit,
        {
          width: orbitSize,
          height: orbitSize,
          borderRadius: orbitSize / 2,
          marginLeft: -orbitSize / 2,
          marginTop: -orbitSize / 2,
          transform: [{ rotate }],
        },
      ]}
    >
      <View
        style={[
          styles.planet,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            top: -size / 2,
            left: orbitSize / 2 - size / 2,
          },
        ]}
      />
    </Animated.View>
  );
};

const LoginScreen: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const { setUser, setAuthState } = useUser();
  const { setMapaNatal } = useChart();

  const [isLoading, setIsLoading] = useState(false);

  const googleRedirectUri =
  process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI;

const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID!,
  redirectUri: googleRedirectUri,
  selectAccount: true,
});

  // Recalcula as estrelas quando as dimensões da janela mudarem.
  const stars = useMemo<StarData[]>(
    () =>
      Array.from({ length: 50 }).map(() => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2 + 1,
        duration: Math.random() * 2000 + 1000,
      })),
    [width, height]
  );

  // Mantém o sistema solar grande e proporcional à tela, inclusive em paisagem.
  // O limite superior evita que ele fique excessivo em monitores muito largos.
  const orbitSize = Math.max(220, Math.min(width * 0.6, height * 0.6, 760));
  const orbitScale = orbitSize / 330;
  const horizontalPadding = Math.min(32, Math.max(18, width * 0.07));

  // Processa tanto o login Google quanto os usuários de teste.
  const handleLogin = async (credential: string) => {
    if (isLoading) return;

    setIsLoading(true);

    try {
      const data = await login(credential);
      if (!data) return;

      await setToken("access_token", String(data.access_token));
      await setToken("refresh_token", String(data.refresh_token));

      setUser(data.user);

      if (!data.user.isProfileComplete) {
        setAuthState("needsProfileCompletion");
        return;
      }

      const astroMap = mapToAstroMap(data.user.astroProfile);
      setMapaNatal(astroMap);
      setAuthState("loggedIn");
    } catch (error) {
      console.error("Erro ao concluir login:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Login com Google.
  const handleGoogleLogin = async () => {
    try {
      await promptAsync();
    } catch (error) {
      console.error("Erro ao abrir Google Login:", error);
    }
  };

  // Processa o retorno do Google.
  useEffect(() => {
    if (response?.type !== "success") return;

    const credential = response.params?.id_token;

    if (!credential) {
      console.error("Google não retornou ID Token");
      return;
    }

    handleLogin(credential);
  }, [response]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Fundo animado: fica atrás de todo o conteúdo e não intercepta toques. */}
        <View pointerEvents="none" style={styles.background}>
          {stars.map((star, index) => (
            <Star key={index} {...star} />
          ))}

        </View>

        {/* O ScrollView evita cortes em aparelhos com pouca altura. */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: horizontalPadding,
              paddingVertical: Math.min(28, Math.max(18, height * 0.035)),
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentColumn}>
            {/*
              Esta seção engloba os dois textos e o sistema solar.
              A animação ocupa o fundo de toda a seção, por trás do conteúdo.
            */}
            <View style={styles.introSection}>
              <View pointerEvents="none" style={styles.solarBackground}>
                <View
                  style={[
                    styles.solarSystem,
                    {
                      width: orbitSize,
                      height: orbitSize,
                      left: "50%",
                      top: "50%",
                      marginLeft: -orbitSize / 2,
                      marginTop: -orbitSize / 2,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.sun,
                      {
                        width: 45 * orbitScale,
                        height: 45 * orbitScale,
                        borderRadius: (45 * orbitScale) / 2,
                        left: (orbitSize - 45 * orbitScale) / 2,
                        top: (orbitSize - 45 * orbitScale) / 2,
                      },
                    ]}
                  />

                  {planets.map((planet, index) => (
                    <OrbitPlanet
                      key={index}
                      orbitSize={orbitSize * planet.orbitRatio}
                      size={Math.max(7, planet.size * orbitScale)}
                      color={planet.color}
                      duration={planet.duration}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.heroContainer}>
                <Text style={styles.welcome}>Bem-vindo ao</Text>
                <Text
                  style={[
                    styles.appName,
                    { fontSize: width < 360 ? 34 : 38 },
                  ]}
                >
                  AstralApp
                </Text>
              </View>

              <View style={styles.introFooter}>
                <Text style={[styles.title, { fontSize: width < 360 ? 25 : 28 }]}>
                  Explore o universo
                </Text>
                <Text style={styles.subtitle}>Escolha um perfil para entrar</Text>
              </View>
            </View>

            <View style={styles.bottomContainer}>
              <View style={styles.testButtonsContainer}>
                <Text style={styles.testLabel}>Entrar como:</Text>

                <View style={styles.testButtonsRow}>
                  {TEST_USERS.map((user) => (
                    <TouchableOpacity
                      key={user.type}
                      style={[
                        styles.actionButton,
                        styles.testButton,
                        isLoading && styles.disabledButton,
                      ]}
                      onPress={() => handleLogin(user.credential)}
                      disabled={isLoading}
                      activeOpacity={0.8}
                    >
                      <MaterialCommunityIcons
                        name={USER_ICONS[user.type]}
                        size={20}
                        color="#111827"
                        style={styles.testButtonIcon}
                      />
                      <Text style={styles.testButtonText}>
                        {user.type === "Comum"
                          ? "Usuário\nTeste"
                          : user.type === "Astrólogo"
                          ? "Astrólogo\nTeste"
                          : "Admin\nTeste"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.separator}>
                <View style={styles.separatorLine} />
                <Text style={styles.separatorText}>ou</Text>
                <View style={styles.separatorLine} />
              </View>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.googleButton,
                  (!request || isLoading) && styles.disabledButton,
                ]}
                onPress={handleGoogleLogin}
                activeOpacity={0.8}
                disabled={!request || isLoading}
              >
                <Text style={styles.googleIcon}>G</Text>
                <Text style={styles.actionButtonText}>Continuar com Google</Text>
              </TouchableOpacity>

              {isLoading && <Text style={styles.loadingText}>Entrando...</Text>}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#020617",
  },
  container: {
    flex: 1,
    position: "relative",
    backgroundColor: "#020617",
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    overflow: "hidden",
  },
  solarSystem: {
    position: "absolute",
  },
  scrollView: {
    flex: 1,
    zIndex: 1,
  },
  content: {
    flexGrow: 1,
  },
  contentColumn: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    flexGrow: 1,
    justifyContent: "space-between",
  },
  introSection: {
    flex: 1,
    minHeight: 330,
    justifyContent: "space-between",
    position: "relative",
    overflow: "visible",
  },
  solarBackground: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  heroContainer: {
    alignItems: "center",
    paddingTop: 12,
    zIndex: 1,
  },
  introFooter: {
    alignItems: "center",
    zIndex: 1,
  },
  welcome: {
    color: "#CBD5E1",
    fontSize: 20,
    fontWeight: "400",
  },
  appName: {
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4,
  },
  bottomContainer: {
    width: "100%",
    alignItems: "center",
    paddingBottom: 4,
  },
  title: {
    color: "#FFFFFF",
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 18,
  },
  testButtonsContainer: {
    width: "100%",
  },
  testButtonsRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  testLabel: {
    color: "#94A3B8",
    fontSize: 13,
    marginBottom: 10,
    textAlign: "center",
  },
  // Os três botões ficam em linha, com a mesma altura do botão do Google.
  actionButton: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  testButton: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 3,
  },
  testButtonIcon: {
    marginRight: 4,
    flexShrink: 0,
  },
  testButtonText: {
    color: "#111827",
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    textAlign: "center",
    flexShrink: 1,
  },
  googleButton: {
    width: "100%",
  },
  actionButtonText: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  googleIcon: {
    color: "#4285F4",
    fontSize: 20,
    fontWeight: "bold",
    marginRight: 12,
  },
  disabledButton: {
    opacity: 0.5,
  },
  separator: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginVertical: 12,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  separatorText: {
    color: "#94A3B8",
    marginHorizontal: 14,
    fontSize: 13,
  },
  loadingText: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 12,
  },
  sun: {
    position: "absolute",
    backgroundColor: "#FFA500",
    shadowColor: "#FFA500",
    shadowOpacity: 0.8,
    shadowRadius: 35,
    elevation: 8,
    opacity: 0.8,
  },
  orbit: {
    position: "absolute",
    left: "50%",
    top: "50%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    justifyContent: "flex-start",
    alignItems: "center",
    opacity: 0.65,
  },
  planet: {
    position: "absolute",
    opacity: 0.8,
  },
  star: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
  },
});
