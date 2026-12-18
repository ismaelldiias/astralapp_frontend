import { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from "react-native";
import SelectDateTime, { DateTimeForm } from "../components/SelectDateTime";
import SelectPlace, { PlaceForm } from "../components/SelectPlace";
import { useUser } from "../contexts/UserContext";
import { useChart } from "../contexts/ChartContext";
import { completeProfile } from "../services/userService";
import { mapToAstroMap } from "../../src/utils/charMapper";
import { showErrorToast } from "../utils/toast";
import { getApiCompleteProfileErrorMessage } from "../utils/apiErrorMessage";

const NICKNAME_MAX_LENGTH = 30;

const { width, height } = Dimensions.get("window");

interface Star {
  left: number;
  top: number;
  size: number;
}

const stars: Star[] = Array.from({ length: 45 }).map(() => ({
  left: Math.random() * width,
  top: Math.random() * height,
  size: Math.random() * 3 + 1,
}));

const CompleteProfileScreen: React.FC = () => {
  const { user, setUser, setAuthState } = useUser();
  const { setMapaNatal } = useChart();

  const [nickname, setNickname] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const [dateTimeForm, setDateTimeForm] = useState<DateTimeForm>({
    day: "",
    month: "",
    year: "",
    hour: "",
    minute: "",
    unknownTime: false,
  });

  const [placeForm, setPlaceForm] = useState<PlaceForm>({
    id: "",
    type: "",
    place: "",
    latitude: "",
    longitude: "",
    timezone: "",
  });

  const handleNicknameChange = (text: string) => {
    const sanitizedText = text
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, "");

    if (sanitizedText.length > NICKNAME_MAX_LENGTH) {
        showErrorToast(
        `O nickname pode ter no máximo ${NICKNAME_MAX_LENGTH} caracteres.`
        );
    }

    setNickname(sanitizedText.slice(0, NICKNAME_MAX_LENGTH));
  };

  const handleCompleteProfile = async () => {
    if (saving) return;

    const trimmedNickname = nickname.trim();

    if (!trimmedNickname) {
      showErrorToast("Informe como quer ser identificado.");
      return;
    }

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

    setSaving(true);

    try {
      const result = await completeProfile({
        nickname: trimmedNickname,
        day: dateTimeForm.day,
        month: dateTimeForm.month,
        year: dateTimeForm.year,
        // hora desconhecida: mesmo padrão usado na edição do mapa (12:00)
        hour: dateTimeForm.unknownTime ? "12" : dateTimeForm.hour,
        minute: dateTimeForm.unknownTime ? "0" : dateTimeForm.minute,
        unknownTime: dateTimeForm.unknownTime ?? false,
        latitude: placeForm.latitude,
        longitude: placeForm.longitude,
        timezone: placeForm.timezone,
        local: placeForm.place,
        typePlace: placeForm.type,
      });

      if (!result.success) {
        // inclui "nickname já cadastrado" (409)
        showErrorToast(getApiCompleteProfileErrorMessage(result));
        return;
      }

      const newUser = result.data?.user;

      if (!newUser) {
        showErrorToast("Resposta inválida do servidor. Tente novamente.");
        return;
      }

      setUser(newUser);
      setMapaNatal(mapToAstroMap(newUser.astroProfile));
      setAuthState("loggedIn");
    } catch (error) {
      console.error("CompleteProfileScreen:", error);
      showErrorToast("Ocorreu um erro inesperado. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const email = user?.email ?? "";
  const initial = email ? email.charAt(0).toUpperCase() : "?";

  return (
    <SafeAreaView style={styles.container}>
      {/* Estrelas */}
      {stars.map((star, index) => (
        <View
          key={index}
          style={[
            styles.star,
            {
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              borderRadius: star.size / 2,
            },
          ]}
        />
      ))}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Seu mapa começa aqui</Text>

          <Text style={styles.subtitle}>
            Complete seus dados para gerar sua leitura astral
          </Text>
        </View>

        <View style={styles.accountBox}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.accountInfo}>
            <Text style={styles.accountLabel}>Conta conectada</Text>

            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
          </View>

          {/* <TouchableOpacity>
            <Text style={styles.changeAccount}>Trocar</Text>
          </TouchableOpacity> */}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Escolha seu nickname</Text>

          <TextInput
            style={styles.input}
            placeholder="Digite seu nickname"
            placeholderTextColor="#9CA3AF"
            value={nickname}
            onChangeText={handleNicknameChange}
            editable={!saving}
          />
          <Text style={styles.counter}>
            {nickname.length}/{NICKNAME_MAX_LENGTH}
          </Text>

          <Text style={styles.label}>Data e hora de nascimento</Text>

          <SelectDateTime
            form={dateTimeForm}
            setForm={setDateTimeForm}
            letUnknownTime={true}
          />

          <Text style={styles.label}>Local de nascimento</Text>

          <SelectPlace form={placeForm} setForm={setPlaceForm} />

          <TouchableOpacity
            style={[styles.button, saving && styles.disabledButton]}
            onPress={handleCompleteProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Gerar mapa astral</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default CompleteProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617",
  },

  content: {
    padding: 24,
    paddingBottom: 50,
  },

  header: {
    marginTop: 35,
    marginBottom: 25,
    alignItems: "center",
  },

  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
  },

  subtitle: {
    color: "#CBD5E1",
    fontSize: 15,
    marginTop: 8,
    textAlign: "center",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    shadowOpacity: 0.15,
    shadowRadius: 18,
    elevation: 8,
  },

  label: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 18,
    color: "#111827",
  },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    backgroundColor: "#fff",
    color: "#111827",
  },

  counter: {
    alignSelf: "flex-end",
    marginTop: 6,
    fontSize: 12,
    color: "#64748B",
  },

  button: {
    marginTop: 28,
    backgroundColor: "#111827",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  star: {
    position: "absolute",
    backgroundColor: "white",
    opacity: 0.5,
  },

  accountBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },

  accountInfo: {
    flex: 1,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#111827",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  avatarText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  accountLabel: {
    fontSize: 12,
    color: "#64748B",
  },

  email: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },

  changeAccount: {
    color: "#2563EB",
    fontWeight: "600",
  },
});
