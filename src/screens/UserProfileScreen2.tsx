import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useFonts } from "expo-font";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useUser, type User } from "../contexts/UserContext";
import { AstroMap, useChart } from "../contexts/ChartContext";
import SelectDateTime, { DateTimeForm } from "../components/SelectDateTime";
import SelectPlace, { PlaceForm } from "../components/SelectPlace";
import Popup from "../components/Popup2";
import generateChart from "../services/chartService";
import { useAppLogout } from "../services/authService";
import {
  AdminUserDetail,
  AssignableRole,
  adminActivateUsers,
  adminDeactivateUsers,
  adminDeleteUser,
  adminGetUserById,
  adminUpdateUserNickname,
  adminUpdateUserRole,
  deleteMyAccount,
  updateMyNickname,
} from "../services/userService";
import { mapToAstroMap } from "../../src/utils/charMapper";
import { getDateTimeForm } from "../../src/utils/dateUtils";
import { getSignByIndex } from "../constants/astrology";
import { showErrorToast, showSuccessToast } from "../utils/toast";
import {
  getApiChartErrorMessage,
  getApiUserErrorMessage,
} from "../utils/apiErrorMessage";

import { useTheme } from "../contexts/ThemeContext";

const useScreenStyles = () => {
  const { theme } = useTheme();

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    content: {
      padding: 20,
      paddingBottom: 40,
    },

    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },

    loadingText: {
      color: theme.colors.text,
      fontSize: 16,
      textAlign: "center",
    },

    loadingSpacing: {
      marginTop: 14,
    },

    retryButton: {
      alignSelf: "stretch",
      marginTop: 20,
    },

    // Cabeçalho da conta
    accountCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },

    avatar: {
      width: 54,
      height: 54,
      borderRadius: 27,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primary,
      marginRight: 14,
    },

    avatarText: {
      color: "#FFFFFF",
      fontSize: 24,
      fontFamily: "HamburgSymbols",
    },

    accountInfo: {
      flex: 1,
    },

    nameRow: {
      flexDirection: "row",
      alignItems: "center",
    },

    accountName: {
      color: theme.colors.text,
      fontSize: 17,
      fontWeight: "700",
      flexShrink: 1,
    },

    nameAction: {
      padding: 4,
      marginLeft: 4,
    },

    nicknameInput: {
      flex: 1,
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: "600",
      borderWidth: 1,
      borderColor: theme.colors.primary,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: theme.colors.inputBackground,
    },

    nicknameCounter: {
      alignSelf: "flex-end",
      color: theme.colors.textSecondary,
      fontSize: 11,
      marginTop: 4,
    },

    emailRow: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      marginTop: 4,
      gap: 6,
    },

    accountEmail: {
      color: theme.colors.textSecondary,
      fontSize: 13,
      flexShrink: 1,
    },

    copyIconButton: {
      padding: 2,
    },

    badges: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 10,
    },

    roleBadge: {
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
    },

    roleBadgeText: {
      color: theme.colors.primary,
      fontSize: 12,
      fontWeight: "600",
    },

    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
    },

    activeBadge: {
      backgroundColor: theme.colors.successSoft,
    },

    inactiveBadge: {
      backgroundColor: theme.colors.errorSoft,
    },

    statusText: {
      fontSize: 12,
      fontWeight: "600",
    },

    // Cards
    card: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 18,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },

    sectionTitle: {
      color: theme.colors.text,
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 16,
    },

    label: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "600",
      marginTop: 14,
      marginBottom: 8,
    },

    description: {
      color: theme.colors.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      marginBottom: 12,
    },

    // Botões
    primaryButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 10,
      padding: 15,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 22,
    },

    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700",
      textAlign: "center",
    },

    disabledButton: {
      opacity: 0.6,
    },

    secondaryButton: {
      borderWidth: 1,
      borderColor: theme.colors.primary,
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 12,
    },

    secondaryButtonText: {
      color: theme.colors.primary,
      fontSize: 14,
      fontWeight: "600",
      textAlign: "center",
    },

    // Dados de nascimento
    birthDataHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4,
    },

    editIconButton: {
      padding: 6,
      marginTop: -8,
    },

    birthDataActions: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
      marginTop: 22,
    },

    cancelBirthButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },

    cancelBirthButtonText: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "600",
    },

    saveBirthButton: {
      flex: 1,
      marginTop: 0,
    },

    // Administração
    adminCard: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 18,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },

    adminInfo: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },

    adminInfoLabel: {
      color: theme.colors.textSecondary,
      fontSize: 14,
    },

    adminInfoValue: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "700",
    },

    adminButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 14,
    },

    adminButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700",
    },

    statusButton: {
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 14,
    },

    deactivateButton: {
      backgroundColor: theme.colors.error,
    },

    activateButton: {
      backgroundColor: theme.colors.success,
    },

    // Excluir conta
    dangerCard: {
      backgroundColor: theme.colors.dangerSurface,
      borderRadius: 16,
      padding: 18,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: theme.colors.error,
    },

    deleteButton: {
      backgroundColor: theme.colors.error,
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },

    // Modal
    modalOverlay: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },

    confirmModal: {
      width: "100%",
      maxWidth: 400,
      backgroundColor: theme.colors.card,
      borderRadius: 20,
      padding: 22,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },

    modalIcon: {
      width: 54,
      height: 54,
      borderRadius: 27,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "center",
      marginBottom: 16,
    },

    modalTitle: {
      color: theme.colors.text,
      fontSize: 19,
      fontWeight: "700",
      textAlign: "center",
      marginBottom: 10,
    },

    modalMessage: {
      color: theme.colors.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      textAlign: "center",
      marginBottom: 24,
    },

    modalActions: {
      flexDirection: "row",
      gap: 10,
    },

    modalCancelButton: {
      flex: 1,
      backgroundColor: theme.colors.surface,
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      justifyContent: "center",
    },

    modalCancelText: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: "600",
    },

    modalConfirmButton: {
      flex: 1,
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      justifyContent: "center",
    },

    modalConfirmText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700",
    },
  });

};

// --------------------------------------------------
// TIPOS
// --------------------------------------------------

type UserRole = User["role"];

/**
 * Usuário exibido na tela. É o mesmo User do contexto,
 * com campos opcionais extras que o admin recebe da API.
 */
type ProfileUser = User & {
  isActive?: boolean;
};

interface ScreenProps {
  route?: {
    params?: {
      mode?: "admin";
      /** id do usuário a carregar (modo admin) */
      userId?: string;
      /** alternativa: se vier o objeto, só o user_id dele é usado */
      user?: { user_id?: string };
    };
  };
  navigation?: { goBack: () => void };
}

// --------------------------------------------------
// VALORES INICIAIS E AUXILIARES
// --------------------------------------------------

const NICKNAME_MAX_LENGTH = 30;

const EMPTY_DATE_TIME: DateTimeForm = {
  day: "",
  month: "",
  year: "",
  hour: "",
  minute: "",
  unknownTime: false,
};

const EMPTY_PLACE: PlaceForm = {
  id: "",
  type: "",
  place: "",
  latitude: "",
  longitude: "",
  timezone: "",
};

function getDateTimeFormFromChart(chart?: AstroMap | null): DateTimeForm {
  const info = chart?.chart_information;

  if (!info?.iso_formatted_local_datetime) return { ...EMPTY_DATE_TIME };

  return getDateTimeForm(
    info.iso_formatted_local_datetime,
    info.unknownTime === true
  );
}

function getPlaceFormFromChart(chart?: AstroMap | null): PlaceForm {
  const info = chart?.chart_information;

  if (!info) return { ...EMPTY_PLACE };

  return {
    id: "",
    type: info.typePlace ?? "",
    place: info.local ?? "",
    latitude: String(info.lat ?? ""),
    longitude: String(info.lng ?? ""),
    timezone: info.tz_str ?? "",
  };
}

function getRoleLabel(role?: UserRole): string {
  if (role === "admin") return "Administrador";
  if (role === "astrologer") return "Astrólogo";
  return "Usuário";
}

// Converte a resposta de GET /admin/users/<id> para o formato usado na tela
function toProfileUser(d: AdminUserDetail): ProfileUser {
  return {
    user_id: d._id,
    email: d.email,
    nickname: d.nickname ?? "",
    role: d.role,
    groups: d.groups ?? [],
    isProfileComplete: d.isProfileComplete ?? false,
    isActive: d.isActive,
    natal_chart_id: d.natal_chart_id ?? "",
    provider: d.provider,
  } as unknown as ProfileUser;
}



interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  color: string;
  confirmText: string;
  destructive?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  visible,
  title,
  message,
  icon,
  color,
  confirmText,
  destructive = false,
  loading = false,
  onCancel,
  onConfirm,
}) => {
  const styles = useScreenStyles();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.confirmModal}>
          <View
            style={[
              styles.modalIcon,
              { backgroundColor: `${color}22` },
            ]}
          >
            <MaterialCommunityIcons
              name={icon}
              size={34}
              color={color}
            />
          </View>

          <Text style={styles.modalTitle}>{title}</Text>

          <Text style={styles.modalMessage}>{message}</Text>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={onCancel}
              disabled={loading}
            >
              <Text style={styles.modalCancelText}>
                Cancelar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modalConfirmButton,
                { backgroundColor: color },
                loading && styles.disabledButton,
              ]}
              onPress={onConfirm}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.modalConfirmText}>
                  {confirmText}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};




// --------------------------------------------------
// TELA PRINCIPAL
// Decide DE ONDE vêm os dados:
//  - usuário comum -> contextos globais
//  - admin         -> GET /admin/users/<id> ao abrir a tela
// --------------------------------------------------

const UserProfileScreen: React.FC<ScreenProps> = ({ route, navigation }) => {
  const { theme } = useTheme();
  const styles = useScreenStyles();
  const { user: authUser, setUser } = useUser();
  const { mapaNatal, setMapaNatal } = useChart();
  const logout = useAppLogout();

  const isAdminMode = route?.params?.mode === "admin";
  const adminUserId = route?.params?.userId ?? route?.params?.user?.user_id;

  // Estado usado SOMENTE no modo admin
  const [adminUser, setAdminUser] = useState<ProfileUser | null>(null);
  const [adminChart, setAdminChart] = useState<AstroMap | null>(null);
  const [adminLoading, setAdminLoading] = useState(isAdminMode);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadAdminUser = useCallback(
    async (isRefresh = false) => {
      if (!adminUserId) {
        setAdminError("Usuário não informado.");
        setAdminLoading(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setAdminLoading(true);
      setAdminError(null);

      try {
        const result = await adminGetUserById(adminUserId);

        if (!result.success) {
          const message = getApiUserErrorMessage(
            result,
            "Não foi possível carregar os dados do usuário."
          );
          setAdminError(message);
          showErrorToast(message);
          return;
        }

        setAdminUser(toProfileUser(result.data));
        setAdminChart(
          result.data.astroProfile
            ? mapToAstroMap(result.data.astroProfile)
            : null
        );
      } catch (error) {
        console.error("Erro ao carregar usuário:", error);
        const message = "Não foi possível carregar os dados do usuário.";
        setAdminError(message);
        showErrorToast(message);
      } finally {
        setAdminLoading(false);
        setRefreshing(false);
      }
    },
    [adminUserId]
  );

  useEffect(() => {
    if (isAdminMode) loadAdminUser();
  }, [isAdminMode, loadAdminUser]);

  // Fonte dos dados (derivada, sem copiar para outro estado)
  const targetUser: ProfileUser | null = isAdminMode ? adminUser : authUser;
  const targetChart: AstroMap | null = isAdminMode ? adminChart : mapaNatal;

  // Admin só gerencia contas de outras pessoas e nunca de outros admins
  const canManageAccount =
        isAdminMode &&
        authUser?.role === "admin" &&
        !!targetUser &&
        targetUser.role !== "admin" &&
        targetUser.user_id !== authUser.user_id;

  // O próprio usuário sempre edita o nickname; o admin só nas contas que gerencia
  const canEditNickname = !isAdminMode || canManageAccount;

  // Depois de gerar um novo mapa, atualiza a fonte correta
  const handleChartUpdated = (chart: AstroMap) => {
    if (isAdminMode) {
      setAdminChart(chart);
    } else {
      setMapaNatal(chart);
    }
  };

  const handleSaveNickname = async (nickname: string): Promise<boolean> => {
    if (!targetUser) return false;

    const result = isAdminMode
      ? await adminUpdateUserNickname(targetUser.user_id, nickname)
      : await updateMyNickname(nickname);

    if (!result.success) {
      showErrorToast(
        getApiUserErrorMessage(result, "Não foi possível alterar o nickname.")
      );
      return false;
    }

    const saved = result.data?.nickname ?? nickname;

    if (isAdminMode) {
      setAdminUser((prev) => (prev ? { ...prev, nickname: saved } : prev));
    } else if (authUser) {
      setUser({ ...authUser, nickname: saved });
    }

    showSuccessToast("Nickname atualizado com sucesso!");
    return true;
  };

  const handleAccountDeleted = async () => {
    showSuccessToast("Conta excluída com sucesso.");

    if (isAdminMode) {
      navigation?.goBack();
    } else {
      await logout();
    }
  };

  // ----- Carregando (admin) -----
  if (isAdminMode && adminLoading && !adminUser) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, styles.loadingSpacing]}>
            Carregando dados do usuário...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ----- Sem usuário -----
  if (!targetUser) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>
            {adminError ?? "Não foi possível identificar o usuário."}
          </Text>

          {isAdminMode && (
            <TouchableOpacity
              style={[styles.secondaryButton, styles.retryButton]}
              onPress={() => loadAdminUser()}
            >
              <Text style={styles.secondaryButtonText}>Tentar novamente</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          isAdminMode ? (
            <RefreshControl
  refreshing={refreshing}
  onRefresh={() => loadAdminUser(true)}
  tintColor={theme.colors.primary}
  colors={[theme.colors.primary]}
/>
          ) : undefined
        }
      >
        <AccountHeader
          user={targetUser}
          chart={targetChart}
          canEditNickname={canEditNickname}
          onSaveNickname={handleSaveNickname}
        />

        <BirthDataCard
          user={targetUser}
          chart={targetChart}
          isAdminMode={isAdminMode}
          onChartUpdated={handleChartUpdated}
        />

        {canManageAccount && (
          <AdminActionsCard user={targetUser} onUserChange={setAdminUser} />
        )}

        {(!isAdminMode || canManageAccount) && (
          <DeleteAccountCard
            user={targetUser}
            isAdminMode={isAdminMode}
            onDeleted={handleAccountDeleted}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default UserProfileScreen;

// --------------------------------------------------
// COMPONENTE: CABEÇALHO DA CONTA
// (e-mail copiar/enviar + edição do nickname)
// --------------------------------------------------

interface AccountHeaderProps {
  user: ProfileUser;
  chart: AstroMap | null;
  canEditNickname: boolean;
  onSaveNickname: (nickname: string) => Promise<boolean>;
}

const AccountHeader: React.FC<AccountHeaderProps> = ({
  user,
  chart,
  canEditNickname,
  onSaveNickname,
}) => {
  const styles = useScreenStyles();
  const [fontsLoaded] = useFonts({
    HamburgSymbols: require("../../assets/fonts/HamburgSymbols.ttf"),
  });

  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState("");
  const [savingNickname, setSavingNickname] = useState(false);

  const isActive = user.isActive ?? true;
  const isProfileComplete = user.isProfileComplete;

  const handleCopyEmail = async () => {
    if (!user.email) {
      showErrorToast("E-mail não disponível.");
      return;
    }

    await Clipboard.setStringAsync(user.email);
    showSuccessToast("E-mail copiado.");
  };

//   const handleSendEmail = async () => {
//     if (!user.email) {
//       showErrorToast("E-mail não disponível.");
//       return;
//     }

//     try {
//       await Linking.openURL(`mailto:${user.email}`);
//     } catch {
//       showErrorToast("Não foi possível abrir o aplicativo de e-mail.");
//     }
//   };

  const startEditingNickname = () => {
    setNicknameDraft(user.nickname ?? "");
    setEditingNickname(true);
  };

  const cancelEditingNickname = () => {
    setEditingNickname(false);
  };

  const handleNicknameChange = (text: string) => {
    if (text.length > NICKNAME_MAX_LENGTH) {
      showErrorToast(
        `O nickname pode ter no máximo ${NICKNAME_MAX_LENGTH} caracteres.`
      );
      setNicknameDraft(text.slice(0, NICKNAME_MAX_LENGTH));
      return;
    }
    setNicknameDraft(text);
  };

  const handleSaveNickname = async () => {
    const nickname = nicknameDraft.trim();

    if (!nickname) {
      showErrorToast("Informe um nickname.");
      return;
    }

    if (nickname === (user.nickname ?? "")) {
      setEditingNickname(false);
      return;
    }

    setSavingNickname(true);
    const ok = await onSaveNickname(nickname);
    setSavingNickname(false);

    if (ok) setEditingNickname(false);
  };

  return (
    <View style={styles.accountCard}>
      <View style={styles.avatar}>
        {fontsLoaded && chart ? (
          <Text style={styles.avatarText}>
            {getSignByIndex(chart.sun.sign_num)?.symbol}
          </Text>
        ) : (
          <MaterialCommunityIcons name="account" size={24} color="#FFFFFF" />
        )}
      </View>

      <View style={styles.accountInfo}>
        {editingNickname ? (
          <View style={styles.nameRow}>
            <TextInput
              style={styles.nicknameInput}
              value={nicknameDraft}
              onChangeText={handleNicknameChange}
              placeholder="Seu nickname"
              placeholderTextColor="#64748B"
              autoFocus
              editable={!savingNickname}
              returnKeyType="done"
              onSubmitEditing={handleSaveNickname}
            />

            {savingNickname ? (
              <ActivityIndicator color="#A78BFA" style={styles.nameAction} />
            ) : (
              <>
                <TouchableOpacity
                  onPress={handleSaveNickname}
                  style={styles.nameAction}
                  accessibilityLabel="Salvar nickname"
                >
                  <MaterialCommunityIcons
                    name="check"
                    size={22}
                    color="#86EFAC"
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={cancelEditingNickname}
                  style={styles.nameAction}
                  accessibilityLabel="Cancelar edição do nickname"
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={22}
                    color="#FCA5A5"
                  />
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : (
          <View style={styles.nameRow}>
            <Text style={styles.accountName} numberOfLines={1}>
              {user.nickname || "Sem nome"}
            </Text>

            {canEditNickname && (
              <TouchableOpacity
                onPress={startEditingNickname}
                style={styles.nameAction}
                activeOpacity={0.7}
                accessibilityLabel="Editar nickname"
              >
                <MaterialCommunityIcons
                  name="pencil"
                  size={18}
                  color="#A78BFA"
                />
              </TouchableOpacity>
            )}
          </View>
        )}

        {editingNickname && (
          <Text style={styles.nicknameCounter}>
            {nicknameDraft.length}/{NICKNAME_MAX_LENGTH}
          </Text>
        )}

        <View style={styles.emailRow}>
          <Text style={styles.accountEmail} numberOfLines={1}>
            {user.email ?? "E-mail indisponível"}
          </Text>

          <TouchableOpacity
            onPress={handleCopyEmail}
            style={styles.copyIconButton}
            activeOpacity={0.7}
            accessibilityLabel="Copiar e-mail"
          >
            <MaterialCommunityIcons
              name="content-copy"
              size={18}
              color="#A78BFA"
            />
          </TouchableOpacity>

          {/* <TouchableOpacity
            onPress={handleSendEmail}
            style={styles.copyIconButton}
            activeOpacity={0.7}
            accessibilityLabel="Enviar e-mail"
          >
            <MaterialCommunityIcons
              name="email-outline"
              size={18}
              color="#A78BFA"
            />
          </TouchableOpacity> */}
        </View>

        <View style={styles.badges}>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{getRoleLabel(user.role)}</Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              isActive ? styles.activeBadge : styles.inactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: isActive ? "#166534" : "#991B1B" },
              ]}
            >
              {isActive ? "Ativo" : "Inativo"}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              isProfileComplete ? styles.activeBadge : styles.inactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: isProfileComplete ? "#166534" : "#991B1B" },
              ]}
            >
              {isProfileComplete ? "Perfil completo" : "Perfil incompleto"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// --------------------------------------------------
// COMPONENTE: DADOS DE NASCIMENTO (editar / salvar / cancelar)
// --------------------------------------------------

interface BirthDataCardProps {
  user: ProfileUser;
  chart: AstroMap | null;
  isAdminMode: boolean;
  onChartUpdated: (chart: AstroMap) => void;
}

const BirthDataCard: React.FC<BirthDataCardProps> = ({
  user,
  chart,
  isAdminMode,
  onChartUpdated,
}) => {
  const styles = useScreenStyles();
  const [dateTimeForm, setDateTimeForm] = useState<DateTimeForm>(() =>
    getDateTimeFormFromChart(chart)
  );
  const [placeForm, setPlaceForm] = useState<PlaceForm>(() =>
    getPlaceFormFromChart(chart)
  );

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mapPopupVisible, setMapPopupVisible] = useState(false);

  // Valores de antes da edição (para o botão Cancelar)
  const [originalDateTime, setOriginalDateTime] = useState<DateTimeForm>({
    ...dateTimeForm,
  });
  const [originalPlace, setOriginalPlace] = useState<PlaceForm>({
    ...placeForm,
  });

  // Quando o mapa muda (outro usuário, ou novo mapa gerado),
  // o formulário é preenchido de novo.
  useEffect(() => {
    setDateTimeForm(getDateTimeFormFromChart(chart));
    setPlaceForm(getPlaceFormFromChart(chart));
  }, [chart]);

  const handleEdit = () => {
    setOriginalDateTime({ ...dateTimeForm });
    setOriginalPlace({ ...placeForm });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setDateTimeForm({ ...originalDateTime });
    setPlaceForm({ ...originalPlace });
    setIsEditing(false);
  };

  const handleViewChart = () => {
    if (!chart) {
      showErrorToast("Não foi possível localizar os dados do mapa natal.");
      return;
    }
    setMapPopupVisible(true);
  };

  const handleSave = async () => {
    if (!dateTimeForm.day || !dateTimeForm.month || !dateTimeForm.year) {
      showErrorToast("Preencha a data de nascimento.");
      return;
    }

    if (
      !dateTimeForm.unknownTime &&
      (dateTimeForm.hour === "" || dateTimeForm.minute === "")
    ) {
      showErrorToast(
        "Informe a hora de nascimento ou marque que ela é desconhecida."
      );
      return;
    }

    if (
      !placeForm.place ||
      !placeForm.latitude ||
      !placeForm.longitude ||
      !placeForm.timezone
    ) {
      showErrorToast("Selecione o local de nascimento.");
      return;
    }

    const chartId = user.natal_chart_id;

    // checado ANTES do setSaving para o botão não ficar travado em loading
    if (!chartId) {
      showErrorToast(
        "Não foi possível identificar o mapa natal para atualização."
      );
      return;
    }

    setSaving(true);

    try {
      const result = await generateChart(
        (user.nickname ?? "").trim(),
        dateTimeForm.year,
        dateTimeForm.month,
        dateTimeForm.day,
        dateTimeForm.unknownTime ? "12" : dateTimeForm.hour,
        dateTimeForm.unknownTime ? "0" : dateTimeForm.minute,
        placeForm.latitude,
        placeForm.longitude,
        placeForm.timezone,
        placeForm.place,
        dateTimeForm.unknownTime ?? false,
        placeForm.type,
        {
          mode: "update",
          chartId,
          ...(isAdminMode ? { userId: user.user_id } : {}),
        }
      );

      if (!result) {
        showErrorToast("Não foi possível atualizar o mapa natal.");
        return;
      }

      if (!result.success) {
        showErrorToast(getApiChartErrorMessage(result));
        return;
      }

      // O useEffect([chart]) acima atualiza os formulários sozinho
      onChartUpdated(result.data.astroMap);
      setIsEditing(false);
      showSuccessToast("Mapa natal atualizado com sucesso!");
    } catch (error: unknown) {
      console.error("Erro ao atualizar mapa natal:", error);
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao atualizar o mapa natal."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.birthDataHeader}>
        <Text style={styles.sectionTitle}>Dados de nascimento</Text>

        {!isEditing && (
          <TouchableOpacity
            onPress={handleEdit}
            style={styles.editIconButton}
            activeOpacity={0.7}
            accessibilityLabel="Editar dados de nascimento"
          >
            <MaterialCommunityIcons name="pencil" size={24} color="#A78BFA" />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.description}>
        Ao alterar esses dados, um novo mapa natal será gerado.
      </Text>

      <Text style={styles.label}>Data e hora de nascimento</Text>
      <SelectDateTime
        form={dateTimeForm}
        setForm={setDateTimeForm}
        letUnknownTime={true}
        editable={isEditing}
      />

      <Text style={styles.label}>Local de nascimento</Text>
      <SelectPlace
        form={placeForm}
        setForm={setPlaceForm}
        editable={isEditing}
      />

      {isEditing ? (
        <View style={styles.birthDataActions}>
          <TouchableOpacity
            style={styles.cancelBirthButton}
            onPress={handleCancel}
            disabled={saving}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="close" size={20} color="#E2E8F0" />
            <Text style={styles.cancelBirthButtonText}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              styles.saveBirthButton,
              saving && styles.disabledButton,
            ]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.7}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Salvar dados e gerar novo mapa
              </Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleViewChart}
        >
          <Text style={styles.secondaryButtonText}>Visualizar mapa natal</Text>
        </TouchableOpacity>
      )}

      {chart && (
        <Popup
          visible={mapPopupVisible}
          onClose={() => setMapPopupVisible(false)}
          mapa={chart}
        />
      )}
    </View>
  );
};

// --------------------------------------------------
// COMPONENTE: AÇÕES DE ADMINISTRADOR (papel e status)
// (só é renderizado quando canManageAccount = true)
// --------------------------------------------------


interface AdminActionsCardProps {
  user: ProfileUser;
  onUserChange: (user: ProfileUser) => void;
}

type AdminAction = "role" | "status" | null;

const AdminActionsCard: React.FC<AdminActionsCardProps> = ({
  user,
  onUserChange,
}) => {
  const { theme } = useTheme();
  const styles = useScreenStyles();
  const [pendingAction, setPendingAction] =
    useState<AdminAction>(null);

  const [roleLoading, setRoleLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const isActive = user.isActive ?? true;

  const newRole: AssignableRole =
    user.role === "astrologer" ? "user" : "astrologer";

  const newStatus = !isActive;

  const handleToggleRole = () => {
    setPendingAction("role");
  };

  const handleToggleStatus = () => {
    setPendingAction("status");
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;

    const action = pendingAction;

    if (action === "role") {
      setRoleLoading(true);
    } else {
      setStatusLoading(true);
    }

    try {
      if (action === "role") {
        const result = await adminUpdateUserRole(
          user.user_id,
          newRole
        );

        if (!result.success) {
          showErrorToast(
            getApiUserErrorMessage(
              result,
              "Não foi possível alterar o tipo de conta."
            )
          );
          return;
        }

        onUserChange({
          ...user,
          role: newRole,
        });

        showSuccessToast("O tipo de conta foi atualizado.");
      }

      if (action === "status") {
        const result = newStatus
          ? await adminActivateUsers([user.user_id])
          : await adminDeactivateUsers([user.user_id]);

        if (!result.success) {
          showErrorToast(
            getApiUserErrorMessage(
              result,
              "Não foi possível alterar o status da conta."
            )
          );
          return;
        }

        onUserChange({
          ...user,
          isActive: newStatus,
        });

        showSuccessToast(
          newStatus ? "Conta ativada." : "Conta inativada."
        );
      }

      setPendingAction(null);

    } catch (error) {
      console.error("Erro na ação administrativa:", error);

      showErrorToast(
        "Não foi possível executar a ação."
      );
    } finally {
      setRoleLoading(false);
      setStatusLoading(false);
    }
  };

  const actionLoading = roleLoading || statusLoading;

  return (
    <View style={styles.adminCard}>
      <Text style={styles.sectionTitle}>
        Administração da conta
      </Text>

      <Text style={styles.description}>
        Altere o tipo de conta ou o status deste usuário.
      </Text>

      <View style={styles.adminInfo}>
        <Text style={styles.adminInfoLabel}>
          Tipo de conta
        </Text>

        <Text style={styles.adminInfoValue}>
          {getRoleLabel(user.role)}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.adminButton,
          roleLoading && styles.disabledButton,
        ]}
        onPress={handleToggleRole}
        disabled={actionLoading}
      >
        <Text style={styles.adminButtonText}>
          {user.role === "astrologer"
            ? "Tornar usuário comum"
            : "Tornar astrólogo"}
        </Text>
      </TouchableOpacity>

      <View style={styles.adminInfo}>
        <Text style={styles.adminInfoLabel}>
          Status da conta
        </Text>

        <Text
          style={[
            styles.adminInfoValue,
            { color: isActive ? "#86EFAC" : "#FCA5A5" },
          ]}
        >
          {isActive ? "Ativa" : "Inativa"}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.statusButton,
          isActive
            ? styles.deactivateButton
            : styles.activateButton,
          statusLoading && styles.disabledButton,
        ]}
        onPress={handleToggleStatus}
        disabled={actionLoading}
      >
        <Text style={styles.adminButtonText}>
          {isActive ? "Inativar conta" : "Ativar conta"}
        </Text>
      </TouchableOpacity>

      <ConfirmModal
        visible={pendingAction !== null}
        title={
            pendingAction === "role"
            ? "Alterar tipo de conta"
            : newStatus
                ? "Ativar conta"
                : "Inativar conta"
        }
        message={
            pendingAction === "role"
            ? `Deseja tornar este usuário ${
                newRole === "astrologer"
                    ? "astrólogo"
                    : "comum"
                }?`
            : newStatus
                ? "Deseja ativar esta conta?"
                : "Deseja inativar esta conta?"
        }
        icon={
            pendingAction === "role"
            ? "account-convert"
            : newStatus
                ? "account-check"
                : "account-cancel"
        }
        color={
  pendingAction === "role"
    ? theme.colors.primary
    : newStatus
      ? theme.colors.success
      : theme.colors.error
}
        confirmText="Confirmar"
        destructive={
            pendingAction === "status" && !newStatus
        }
        loading={actionLoading}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleConfirm}
        />
    </View>
  );
};


// --------------------------------------------------
// COMPONENTE: EXCLUIR CONTA
//  - usuário: DELETE /users/me  -> onDeleted faz o logout
//  - admin:   DELETE /admin/users/<id> -> onDeleted volta para a lista
// --------------------------------------------------

interface DeleteAccountCardProps {
  user: ProfileUser;
  isAdminMode: boolean;
  onDeleted: () => void | Promise<void>;
}


const DeleteAccountCard: React.FC<DeleteAccountCardProps> = ({
  user,
  isAdminMode,
  onDeleted,
}) => {
  const { theme } = useTheme();
  const styles = useScreenStyles();
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const handleDelete = () => {
    setModalVisible(true);
  };

  const confirmDelete = async () => {
    setLoading(true);

    try {
      const result = isAdminMode
        ? await adminDeleteUser(user.user_id)
        : await deleteMyAccount();

      if (!result.success) {
        showErrorToast(
          getApiUserErrorMessage(
            result,
            "Não foi possível excluir a conta."
          )
        );
        return;
      }

      setModalVisible(false);

      showSuccessToast("Conta excluída com sucesso.");

      await onDeleted();

    } catch (error) {
      console.error("Erro ao excluir conta:", error);
      showErrorToast("Não foi possível excluir a conta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.dangerCard}>
      <Text style={styles.sectionTitle}>
        Zona de perigo
      </Text>

      <Text style={styles.description}>
        {isAdminMode
          ? "Excluir a conta remove o acesso deste usuário de forma permanente."
          : "Excluir a sua conta remove o seu acesso de forma permanente."}
      </Text>

      <TouchableOpacity
        style={[
          styles.deleteButton,
          loading && styles.disabledButton,
        ]}
        onPress={handleDelete}
        disabled={loading}
      >
        <Text style={styles.adminButtonText}>
          Deletar conta
        </Text>
      </TouchableOpacity>

      <ConfirmModal
        visible={modalVisible}
        title="Excluir conta"
        message=

            {isAdminMode
          ? (`Deseja excluir permanentemente a conta de ${
            user.nickname || user.email
            }? Esta ação não poderá ser desfeita.`)
          : "Deseja excluir permanentemente a sua conta? Esta ação não poderá ser desfeita."}
            
        
        icon="account-remove"
        color={theme.colors.error}
        confirmText="Excluir"
        destructive
        loading={loading}
        onCancel={() => setModalVisible(false)}
        onConfirm={confirmDelete}
      />
    </View>
  );
};


