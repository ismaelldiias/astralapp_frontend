import React, { useState, useEffect, useMemo } from "react";
import { View, Text, Modal, TouchableOpacity, TextInput, FlatList, StyleSheet } from "react-native";
import chamarApi from "../services/locationService";
import { getPlaces, PlaceItem } from "../services/placesCacheService";
import { convertLatLng } from "../utils/formatLatLng";
import { useTheme } from "../contexts/ThemeContext";

export type PlaceForm = {
  id: string;
  type: string;
  place: string;
  latitude: string;
  longitude: string;
  timezone: string;
};

type SelecionarPlaceProps = {
  form: PlaceForm;
  setForm: React.Dispatch<React.SetStateAction<PlaceForm>>;
  editable?: boolean;
};

export type ResultItem = PlaceItem;

// remove acentos, pontuação e deixa minúsculo: "Fortaleza, Ceará" == "fortaleza ceara"
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ") // vírgula, hífen, etc. viram espaço
    .replace(/\s+/g, " ")
    .trim();

// Quanto menor a pontuação, mais relevante o resultado
// function scorePlace(placeNorm: string, term: string, words: string[]): number {
//   // 1. nome idêntico ao digitado
//   if (placeNorm === term) return 0;

//   // 2. começa exatamente com o que foi digitado ("fortaleza ceara" -> "fortaleza ceara brasil")
//   if (placeNorm.startsWith(term + " ")) return 1;

//   // 3. começa com a primeira palavra digitada ("fortaleza" no início do nome)
//   const placeWords = placeNorm.split(" ");
//   if (placeWords[0] === words[0]) return 2;

//   // 4. o nome começa com o texto, mesmo parcial ("fortal" -> "fortaleza")
//   if (placeNorm.startsWith(words[0])) return 3;

//   // 5. a primeira palavra aparece em outra posição ("cruzeiro de fortaleza")
//   return 4;
// }


function scorePlace(placeOriginal: string, placeNorm: string, term: string, words: string[]): number {
  // Nome original da cidade, antes da vírgula
  const cityName = normalize(placeOriginal.split(",")[0]);

  // 1. Nome da cidade exatamente igual à pesquisa
  if (cityName === term) return 0;

  // 2. Nome completo (incluindo estado/país) exatamente igual
  if (placeNorm === term) return 1;

  // 3. Começa exatamente com o termo pesquisado
  if (placeNorm.startsWith(term + " ")) return 2;

  // 4. Primeira palavra igual à primeira palavra pesquisada
  const placeWords = placeNorm.split(" ");
  if (placeWords[0] === words[0]) return 3;

  // 5. Começa com a primeira palavra, mesmo parcial
  if (placeNorm.startsWith(words[0])) return 4;

  return 5;
}


export default function SelectPlace({ form, setForm, editable = true }: SelecionarPlaceProps) {
  function handleFormChange(field: keyof PlaceForm, value: string | number) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  const { theme } = useTheme();

  
const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    padding: 0,
    marginBottom: 10,
  },
  // inputFake: {
  //   borderWidth: 1.5,
  //   borderColor: theme.colors.text,
  //   padding: 14,
  //   borderRadius: 8,
  // },
  inputFake: {
  borderWidth: 1.5,
  borderColor: theme.colors.text,
  padding: 14,
  borderRadius: 8,
  minWidth: 0,
},
  modalContainer: {
    flex: 1,
    padding: 20,
    paddingTop: 50,
    backgroundColor: theme.colors.background,
  },
  row: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  searchInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    borderRadius: 8,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
  },
  searchButton: {
    backgroundColor: theme.colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  cityItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  rowItem: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  placeText: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  typeChip: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    color: theme.colors.text,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 20,
    color: theme.colors.text,
  },
  cancelButton: {
    marginTop: 20,
    backgroundColor: theme.colors.text,
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  disabledInput: {
    backgroundColor: theme.colors.surface,
  },
});


  const [selectedCity, setSelectedCity] = useState(form.place || "");
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(false);

  // lista em cache (vinda do GET /places, salva no aparelho)
  const [allPlaces, setAllPlaces] = useState<ResultItem[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(true);

  // resultado da busca online (Nominatim); null = mostrando a lista local
  const [apiResults, setApiResults] = useState<ResultItem[] | null>(null);

  useEffect(() => {
    setSelectedCity(form.place || "");
  }, [form.place]);

  // Ao entrar no SelectPlace: usa o cache; só chama a API se nunca foi chamada
  useEffect(() => {
    let active = true;

    getPlaces()
      .then(places => {
        if (active) setAllPlaces(places);
      })
      .finally(() => {
        if (active) setLoadingPlaces(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // local já selecionado (aparece sozinho enquanto o usuário não digitar)
  const currentPlace = useMemo<ResultItem | null>(() => {
    if (!form.place) return null;
    return {
      id: form.id,
      type: form.type,
      place: form.place,
      latitude: form.latitude,
      longitude: form.longitude,
      tz_name: form.timezone,
    };
  }, [form]);

  const localResults = useMemo(() => {
  const term = normalize(searchText);

  // sem digitar: lista escondida, só o local selecionado
  if (!term) return currentPlace ? [currentPlace] : [];

  const words = term.split(" ");

  return allPlaces
    .map(p => ({ p, norm: normalize(p.place) }))
    .filter(({ norm }) => words.every(w => norm.includes(w)))
    //.map(({ p, norm }) => ({ p, score: scorePlace(norm, term, words) }))
    .map(({ p, norm }) => ({
  p,
  score: scorePlace(p.place, norm, term, words)
}))
    .sort((a, b) => a.score - b.score || a.p.place.localeCompare(b.p.place))
    .map(({ p }) => p);
}, [allPlaces, searchText, currentPlace]);

  const results = apiResults ?? localResults;

  const handleChangeSearch = (text: string) => {
    setSearchText(text);
    setApiResults(null); // voltou a digitar: volta para o filtro local
  };

  // Busca online: para cidades que não estão na lista salva
  const handleSearch = async () => {
    setLoading(true);
    try {
      const resultados = await chamarApi(searchText);
      setApiResults(resultados ?? []);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (obj: ResultItem) => {
    setSelectedCity(obj.place);
    handleFormChange("id", obj.id);
    handleFormChange("type", obj.type);
    handleFormChange("place", obj.place);
    handleFormChange("latitude", obj.latitude);
    handleFormChange("longitude", obj.longitude);
    handleFormChange("timezone", obj.tz_name);
    setModalVisible(false);
    setSearchText("");
    setApiResults(null);
  };

  const openModal = () => {
    if (!editable) return;
    setSearchText("");
    setApiResults(null);
    setModalVisible(true);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
  style={[styles.inputFake, !editable && styles.disabledInput]}
  onPress={openModal}
>
  <Text
    numberOfLines={1}
    ellipsizeMode="tail"
    style={{ color: selectedCity ? theme.colors.text : "#999" }}
  >
    {selectedCity || "Selecionar cidade"}
  </Text>
</TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.row}>
            <TextInput
              placeholder="Digite uma cidade..."
              placeholderTextColor={theme.colors.text}
              style={[styles.searchInput, { flex: 1 }]}
              value={searchText}
              onChangeText={handleChangeSearch}
            />
            <TouchableOpacity
              style={styles.searchButton}
              disabled={!searchText || loading}
              onPress={handleSearch}
            >
              <Text style={{ color: theme.colors.background }}>{loading ? "..." : "Buscar"}</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={results}
            keyExtractor={item => String(item.id || item.place)}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            renderItem={({ item }) => {
              const coords = convertLatLng(Number(item.latitude), Number(item.longitude));
              return (
                <TouchableOpacity style={styles.cityItem} onPress={() => handleSelect(item)}>
                  <View style={styles.rowItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.placeText} numberOfLines={2}>
                        {item.place}
                      </Text>

                      <View style={styles.bottomRow}>
                        <View style={styles.typeChip}>
                          <Text style={styles.chipText}>{item.type}</Text>
                        </View>
                        <View>
                          <Text style={{ color: theme.colors.text }}>
                            {coords.longitude} {coords.latitude}
                          </Text>

                          <Text style={{ color: theme.colors.text }}>
                            {item.tz_name}
                          </Text>
                          
                        </View>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              loadingPlaces || loading ? (
                <Text style={styles.emptyText}>Carregando...</Text>
              ) : (
                <Text style={styles.emptyText}>
                  {searchText
                    ? 'Não achou? Toque em "Buscar" para procurar online.'
                    : "Digite o nome de uma cidade para buscar"}
                </Text>
              )
            }
          />

          <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
            <Text style={{ color: theme.colors.background }}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

// const styles = StyleSheet.create({
//   container: { justifyContent: "center", padding: 0, marginBottom: 10 },
//   inputFake: { borderWidth: 1.5, borderColor: "#000", padding: 14, borderRadius: 8 },
//   modalContainer: { flex: 1, padding: 20, paddingTop: 50 },
//   row: { flexDirection: "row", gap: 8, alignItems: "center" },
//   searchInput: {
//     borderWidth: 1, borderColor: "#000", padding: 12, borderRadius: 8,
//   },
//   searchButton: {
//     backgroundColor: "black",
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     borderRadius: 8,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   cityItem: {
//     paddingVertical: 14,
//     borderBottomWidth: 1,
//     borderColor: "#eee",
//   },
//   rowItem: { flexDirection: "row", gap: 12, alignItems: "center" },
//   placeText: { fontSize: 16, fontWeight: "600" },
//   bottomRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
//   typeChip: {
//     backgroundColor: "#eee",
//     paddingHorizontal: 8,
//     paddingVertical: 2,
//     borderRadius: 999,
//   },
//   chipText: { fontSize: 12, color: "#333" },
//   emptyText: { textAlign: "center", marginTop: 20, color: "#999" },
//   cancelButton: {
//     marginTop: 20, backgroundColor: "#000", padding: 14,
//     borderRadius: 8, alignItems: "center",
//   },
//   disabledInput: {
//     backgroundColor: "#eee",
//     color: "#999",
//   },
// });
