//import Icon from "react-native-vector-icons/MaterialIcons";
import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showErrorToast, showWarningToast } from '../utils/toast';
import { useCategories } from "../contexts/CategoryContext";

const Icon = MaterialIcons;

/* DATA */

const ASPECTOS = [
  { label: "Conjunção", value: "CONJUNCAO" },
  { label: "Oposição", value: "OPOSICAO" },
  { label: "Trígono", value: "TRIGONO" },
  { label: "Quadratura", value: "QUADRATURA" },
  { label: "Sextil", value: "SEXTIL" },
];

const PLANETAS = [
  { label: "Sol", value: "SOL" },
  { label: "Lua", value: "LUA" },
  { label: "Mercúrio", value: "MERCURIO" },
  { label: "Vênus", value: "VENUS" },
  { label: "Marte", value: "MARTE" },
  { label: "Júpiter", value: "JUPITER" },
  { label: "Saturno", value: "SATURNO" },
  { label: "Urano", value: "URANO" },
  { label: "Netuno", value: "NETUNO" },
  { label: "Plutão", value: "PLUTAO" },
  { label: "Nodo Norte", value: "NODO_NORTE" },
  { label: "Quíron", value: "QUIRON" },
];

const SIGNOS = [
  { label: "Áries", value: "ARIES" },
  { label: "Touro", value: "TOURO" },
  { label: "Gêmeos", value: "GEMEOS" },
  { label: "Câncer", value: "CANCER" },
  { label: "Leão", value: "LEAO" },
  { label: "Virgem", value: "VIRGEM" },
  { label: "Libra", value: "LIBRA" },
  { label: "Escorpião", value: "ESCORPIAO" },
  { label: "Sagitário", value: "SAGITARIO" },
  { label: "Capricórnio", value: "CAPRICORNIO" },
  { label: "Aquário", value: "AQUARIO" },
  { label: "Peixes", value: "PEIXES" },
];

const CASAS: SelectItem<number>[] = Array.from(
  { length: 12 },
  (_, i) => ({
    label: `Casa ${i + 1}`,
    value: i + 1,
  })
);


const PLANET_IDS: Record<string, string> = {
  SOL: "01",
  LUA: "02",
  MERCURIO: "03",
  VENUS: "04",
  MARTE: "05",
  JUPITER: "06",
  SATURNO: "07",
  URANO: "08",
  NETUNO: "09",
  PLUTAO: "10",
  NODO_NORTE: "12",
  QUIRON: "23"
};

const SIGN_IDS: Record<string, string> = {
  ARIES: "01",
  TOURO: "02",
  GEMEOS: "03",
  CANCER: "04",
  LEAO: "05",
  VIRGEM: "06",
  LIBRA: "07",
  ESCORPIAO: "08",
  SAGITARIO: "09",
  CAPRICORNIO: "10",
  AQUARIO: "11",
  PEIXES: "12",
};

const ASPECT_IDS: Record<string, string> = {
  CONJUNCAO: "01",
  OPOSICAO: "02",
  TRIGONO: "03",
  QUADRATURA: "04",
  SEXTIL: "05",
};

const ALL = "Todos";

const ASPECTOS_COM_TODOS: SelectItem<string>[] = [
  { label: "Todos", value: ALL },
  ...ASPECTOS,
];

const PLANETAS_COM_TODOS: SelectItem<string>[] = [
  { label: "Todos", value: ALL },
  ...PLANETAS,
];

const CASAS_COM_TODOS: SelectItem<string | number>[] = [
  { label: "Todos", value: ALL },
  ...CASAS,
];

const SIGNOS_COM_TODOS: SelectItem<string>[] = [
  { label: "Todos", value: ALL },
  ...SIGNOS,
];


const MAX_CATEGORIES = 50;

/* TYPES */

type FlowType = "Aspecto" | "Planeta" | "Casa";

type Category = {
  id: number;
  type: FlowType | null;
  aspect?: string[] | null;
  p1?: string[] | null;
  p2?: string[] | null;
  planet?: string[] | null;
  sign?: string[] | null;
  house?: number[] | null;
  editing: boolean;
  original?: Partial<Category> | null;
};

type SelectItem<T> = {
  label: string;
  value: T;
};


/* SELECTION HELPERS */

function normalizeSelection<T>(value: T[] | T | null | undefined): T[] {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === null || value === undefined || value === "") {
    return [];
  }

  return [value];
}


function selectionToValues<T>(value: T[] | null | undefined, allValues: T[]): T[] {
  const selected = normalizeSelection(value);

  if (selected.includes(ALL as T)) {
    return allValues;
  }

  return selected;
}

function selectionLabel(
  value: any[] | null | undefined,
  items: any[],
  allLabel: string
): string {
  const selected = normalizeSelection(value);

  if (selected.length === 0) {
    return "Selecionar";
  }

  const realSelected = selected.filter(v => v !== ALL);

  if (
    selected.includes(ALL) ||
    realSelected.length === items.length
  ) {
    return allLabel;
  }

  return realSelected
    .map(v => items.find(item => item.value === v)?.label ?? v)
    .join(", ");
}

/* MAIN */

export default function Categories({ route, navigation }: any) {
  const source = route.params?.source as "artigo" | "youtube";

  const insets = useSafeAreaInsets();

  const {
    getCategories,
    setCategories: saveCategories,
  } = useCategories();

  const initialCodes = getCategories(source);

  const [categories, setLocalCategories] = useState<Category[]>([]);
  const [idCounter, setIdCounter] = useState(1);


  const [modalVisible, setModalVisible] = useState(false);
  const [modalItems, setModalItems] = useState<any[]>([]);
  const [modalSelected, setModalSelected] = useState<any[]>([]);
  const [onSelect, setOnSelect] = useState<(values: any[]) => void>(() => {});

  useEffect(() => {
  const parsed: Category[] = initialCodes.map((code, index) => ({
    id: index + 1,
    editing: false,
    ...codeToCategory(code),
  })) as Category[];

  setLocalCategories(parsed);
  setIdCounter(parsed.length + 1);
}, [initialCodes]);



  function openModal(
    items: any[],
    selectedValues: any[],
    callback: (values: any[]) => void
  ) {
    setModalItems(items);
    setModalSelected(selectedValues);
    setOnSelect(() => callback);
    setModalVisible(true);
  }

  function countExpandedCategories(categories: Category[]): number {
    const codes = categories
      .filter(category => category.type !== null)
      .flatMap(expandCategory);

    return new Set(codes).size;
  }

  function showCategoryLimitWarning(total: number) {
    showWarningToast(
      'Atenção!',
      `O limite de ${MAX_CATEGORIES} categorias foi ultrapassado. Atualmente existem ${total} categorias.`);
  }

  function expandAspectCategory(c: Category): string[] {
    const aspects = selectionToValues(c.aspect, ASPECTOS.map(a => a.value));
    const planets1 = selectionToValues(c.p1, PLANETAS.map(p => p.value));
    const planets2 = selectionToValues(c.p2, PLANETAS.map(p => p.value));

    const result: string[] = [];

    for (const aspect of aspects) {
      for (const p1 of planets1) {
        for (const p2 of planets2) {
          if (p1 === p2) {
            continue;
          }

          result.push(
            categoryToCode({
              ...c,
              aspect: [aspect],
              p1: [p1],
              p2: [p2],
            })
          );
        }
      }
    }

    return result;
  }

  function expandPlanetCategory(c: Category): string[] {
    const planets = selectionToValues(c.planet, PLANETAS.map(p => p.value));
    const signs = c.sign && c.sign.length > 0
      ? selectionToValues(c.sign, SIGNOS.map(s => s.value))
      : [null];

    const houses = c.house && c.house.length > 0
      ? selectionToValues(c.house, CASAS.map(h => h.value))
      : [null];

    const result: string[] = [];

    for (const planet of planets) {
      for (const sign of signs) {
        for (const house of houses) {
          result.push(
            categoryToCode({
              ...c,
              planet: [planet],
              sign: sign ? [sign] : null,
              house: house !== null ? [house] : null,
            })
          );
        }
      }
    }

    return result;
  }

  function expandHouseCategory(c: Category): string[] {
    const houses = selectionToValues(c.house, CASAS.map(h => h.value));
    const signs = selectionToValues(c.sign, SIGNOS.map(s => s.value));

    const result: string[] = [];

    for (const house of houses) {
      for (const sign of signs) {
        result.push(
          categoryToCode({
            ...c,
            house: [house],
            sign: [sign],
          })
        );
      }
    }

    return result;
  }

  function expandCategory(c: Category): string[] {
    if (c.type === "Aspecto") {
      return expandAspectCategory(c);
    }

    if (c.type === "Planeta") {
      return expandPlanetCategory(c);
    }

    if (c.type === "Casa") {
      return expandHouseCategory(c);
    }

    return [];
  }

  function addNewCategory() {
    setLocalCategories(prev => [
      ...prev,
      {
        id: idCounter,
        type: null,
        editing: true,
        original: null,
      },
    ]);
    setIdCounter(idCounter + 1);
  }

  function selectCategoryType(id: number, type: FlowType) {
    updateCategory(id, { type });

    if (type === "Aspecto") {
      openModal(ASPECTOS_COM_TODOS, [], values =>
        updateCategory(id, { aspect: values })
      );
    }

    if (type === "Planeta") {
      openModal(PLANETAS_COM_TODOS, [], values =>
        updateCategory(id, { planet: values })
      );
    }

    if (type === "Casa") {
      openModal(CASAS_COM_TODOS, [], values =>
        updateCategory(id, { house: values })
      );
    }
  }

  function updateCategory(id: number, updates: Partial<Category>) {
    setLocalCategories(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updates } : c))
    );
  }

  function deleteCategory(id: number) {
    setLocalCategories(prev => prev.filter(c => c.id !== id));
  }

function sameSelection(a: any[] | null | undefined, b: any[] | null | undefined) {
  const aa = normalizeSelection(a).filter(v => v !== ALL).sort();
  const bb = normalizeSelection(b).filter(v => v !== ALL).sort();

  return aa.length === bb.length && aa.every((value, index) => value === bb[index]);
}

function isSameCategory(a: Category, b: Category) {
  if (a.type !== b.type) {
    return false;
  }

  if (a.type === "Aspecto") {
    const aAspects = selectionToValues(a.aspect, ASPECTOS.map(x => x.value)).sort();
    const bAspects = selectionToValues(b.aspect, ASPECTOS.map(x => x.value)).sort();

    return (
      sameSelection(aAspects, bAspects) &&
      sameSelection(a.p1, b.p1) &&
      sameSelection(a.p2, b.p2)
    );
  }

  if (a.type === "Planeta") {
    return (
      sameSelection(a.planet, b.planet) &&
      sameSelection(a.sign, b.sign) &&
      sameSelection(a.house, b.house)
    );
  }

  if (a.type === "Casa") {
    return (
      sameSelection(a.house, b.house) &&
      sameSelection(a.sign, b.sign)
    );
  }

  return false;
}

  function saveCategory(id: number) {
    const category = categories.find(c => c.id === id);

    if (!category) {
      return;
    }

    /* =========================
       VALIDAÇÕES DE ESTRUTURA
    ========================== */

    if (category.type === "Aspecto") {
      const aspects = selectionToValues(
        category.aspect,
        ASPECTOS.map(a => a.value)
      );
      const p1 = selectionToValues(
        category.p1,
        PLANETAS.map(p => p.value)
      );
      const p2 = selectionToValues(
        category.p2,
        PLANETAS.map(p => p.value)
      );

      if (!aspects.length || !p1.length || !p2.length) {
        return;
      }

      const validPairs = p1.some(planet1 =>
        p2.some(planet2 => planet1 !== planet2)
      );

      if (!validPairs) {
        showErrorToast(
          "Seleção inválida!",
          "Planeta 1 e Planeta 2 precisam possuir pelo menos uma combinação diferente."
        );
        return;
      }
    }

    if (category.type === "Planeta") {
      const planets = selectionToValues(
        category.planet,
        PLANETAS.map(p => p.value)
      );

      if (!planets.length) {
        return;
      }

      const hasSign = !!category.sign?.length;
      const hasHouse = !!category.house?.length;

      if (!hasSign && !hasHouse) {
        return;
      }
    }

    if (category.type === "Casa") {
      const houses = selectionToValues(
        category.house,
        CASAS.map(h => h.value)
      );

      const signs = selectionToValues(
        category.sign,
        SIGNOS.map(s => s.value)
      );

      if (!houses.length || !signs.length) {
        return;
      }
    }

    /* =========================
       DUPLICIDADE
    ========================== */

    const duplicate = categories.some(c =>
      c.id !== id &&
      !c.editing &&
      isSameCategory(c, category)
    );

    if (duplicate) {
      showErrorToast(
        "Categoria duplicada!",
        "Essa categoria já foi adicionada."
      );
      return;
    }

    /* =========================
       ATUALIZA A CATEGORIA
    ========================== */

    const updatedCategories = categories.map(c =>
      c.id === id
        ? {
            ...c,
            editing: false,
            original: null,
          }
        : c
    );

    setLocalCategories(updatedCategories);

    /* =========================
       VERIFICA O LIMITE
    ========================== */

    const total = countExpandedCategories(updatedCategories);

    if (total > MAX_CATEGORIES) {
      showCategoryLimitWarning(total);
    }
  }

  function cancelEdit(id: number) {

    const category = categories.find(c => c.id === id);

    if (!category) {
      return;
    }

    /* NOVA CATEGORIA */
    if (!category.original) {
      setLocalCategories(prev => prev.filter(c => c.id !== id));
      return;
    }

    /* RESTAURA ESTADO ORIGINAL */
    setLocalCategories(prev =>
      prev.map(c => {

        if (c.id !== id) {
          return c;
        }

        return {
          ...c.original,
          editing: false,
          original: null,
        } as Category;
      })
    );
  }

  function getLabel(list: any[], value: any) {
    return list.find(i => i.value === value)?.label || value;
  }

  function capitalizeFirst(text: string) {
    if (!text) return text;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function formatList(values: string[]) {
    if (values.length === 0) {
      return "";
    }

    if (values.length === 1) {
      return values[0];
    }

    if (values.length === 2) {
      return `${values[0]} e ${values[1]}`;
    }

    return `${values.slice(0, -1).join(", ")} e ${values[values.length - 1]}`;
  }

  function labelsFromSelection(
    values: any[] | null | undefined,
    items: any[],
    allText: string
  ) {
    const selected = normalizeSelection(values);

    if (!selected.length) {
      return "";
    }

    if (
      selected.includes(ALL) ||
      selected.filter(v => v !== ALL).length === items.length
    ) {
      return allText;
    }

    return selected
      .filter(v => v !== ALL)
      .map(v => getLabel(items, v))
      .join(", ");
  }

  function categoryToHumanText(c: Category) {
    let text = "";

    /*
     * ASPECTO
     */
    if (c.type === "Aspecto") {
      const aspecto = labelsFromSelection(
        c.aspect,
        ASPECTOS,
        "todos os aspectos"
      );

      const p1Values = selectionToValues(
        c.p1,
        PLANETAS.map(p => p.value)
      );

      const p2Values = selectionToValues(
        c.p2,
        PLANETAS.map(p => p.value)
      );

      const planetValues = [...new Set([...p1Values, ...p2Values])];

      const planetText = formatList(
        planetValues.map(value => getLabel(PLANETAS, value))
      );

      if (aspecto && planetText) {
        text = `${aspecto} entre ${planetText}`;
      }
    }

    /*
     * PLANETA
     */
    if (c.type === "Planeta") {
      const planeta = labelsFromSelection(
        c.planet,
        PLANETAS,
        "todos os planetas"
      );

      const signo = labelsFromSelection(
        c.sign,
        SIGNOS,
        "todos os signos"
      );

      const casas = labelsFromSelection(
        c.house,
        CASAS,
        "todas as casas"
      );

      const hasSign = !!c.sign?.length;
      const hasHouse = !!c.house?.length;

      if (planeta && hasSign && hasHouse) {
        text = `${planeta} em ${signo} na ${casas}`;
      } else if (planeta && hasSign) {
        text = `${planeta} em ${signo}`;
      } else if (planeta && hasHouse) {
        text = `${planeta} na ${casas}`;
      }
    }

    /*
     * CASA
     */
    if (c.type === "Casa") {
      const casas = labelsFromSelection(
        c.house,
        CASAS,
        "todas as casas"
      );

      const signos = labelsFromSelection(
        c.sign,
        SIGNOS,
        "todos os signos"
      );

      if (casas && signos) {
        text = `${casas} em ${signos}`;
      }
    }

    return capitalizeFirst(text);
  }

  function renderViewMode(c: Category) {

  const text = categoryToHumanText(c);

  return (
    <View style={styles.savedItem}>
      <Text style={styles.savedText}>{text}</Text>

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() =>
            updateCategory(c.id, {
              editing: true,
              original: { ...c },
            })
          }
        >
          <Icon name="edit" size={20} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => deleteCategory(c.id)}>
          <Icon name="delete" size={20} color="#000" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

  function renderEditMode(c: Category) {

    function openSelection(
      type: "aspect" | "planet" | "sign" | "house",
      value: any[] | null | undefined,
      onChange: (values: any[]) => void
    ) {
      let items: Array<{
        label: string;
        value: string | number;
      }>;

      if (type === "aspect") {
        items = ASPECTOS_COM_TODOS;
      } else if (type === "planet") {
        items = PLANETAS_COM_TODOS;
      } else if (type === "sign") {
        items = SIGNOS_COM_TODOS;
      } else {
        items = CASAS_COM_TODOS;
      }

      openModal(items, normalizeSelection(value), onChange);
    }


    function displayValue(
      type: "aspect" | "planet" | "sign" | "house",
      value: any[] | null | undefined
    ) {
      if (type === "aspect") {
        return selectionLabel(
          value,
          ASPECTOS,
          "Todos os aspectos"
        );
      }

      if (type === "planet") {
        return selectionLabel(
          value,
          PLANETAS,
          "Todos os planetas"
        );
      }

      if (type === "sign") {
        return selectionLabel(
          value,
          SIGNOS,
          "Todos os signos"
        );
      }

      if (type === "house") {
        return selectionLabel(
          value,
          CASAS,
          "Todas as casas"
        );
      }

      return "Selecionar";
    }

    return (
      <View style={styles.editingItem}>

        {/* ESCOLHA DO TIPO */}
        {!c.type && (
          <>
            <Text style={styles.typeTitle}>
              Escolha o tipo de categoria
            </Text>

            <View style={styles.typeButtons}>
              <TouchableOpacity
                style={styles.typeButton}
                onPress={() =>
                  selectCategoryType(c.id, "Aspecto")
                }
              >
                <Text style={styles.typeButtonText}>
                  Aspecto
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.typeButton}
                onPress={() =>
                  selectCategoryType(c.id, "Planeta")
                }
              >
                <Text style={styles.typeButtonText}>
                  Planeta
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.typeButton}
                onPress={() =>
                  selectCategoryType(c.id, "Casa")
                }
              >
                <Text style={styles.typeButtonText}>
                  Casa
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ASPECTO */}
        {c.type === "Aspecto" && (
          <View style={styles.parameterList}>

            <View style={styles.parameterRow}>
              <Text style={styles.parameterLabel}>
                ASPECTO
              </Text>

              <PickerButton
                value={displayValue("aspect", c.aspect)}
                onPress={() =>
                  openSelection(
                    "aspect",
                    c.aspect,
                    values =>
                      updateCategory(c.id, {
                        aspect: values,
                      })
                  )
                }
              />
            </View>

            <View style={styles.parameterDivider} />

            <View style={styles.parameterRow}>
              <Text style={styles.parameterLabel}>
                PLANETA 1
              </Text>

              <PickerButton
                value={displayValue("planet", c.p1)}
                onPress={() =>
                  openSelection(
                    "planet",
                    c.p1,
                    values =>
                      updateCategory(c.id, {
                        p1: values,
                      })
                  )
                }
              />
            </View>

            <View style={styles.parameterDivider} />

            <View style={styles.parameterRow}>
              <Text style={styles.parameterLabel}>
                PLANETA 2
              </Text>

              <PickerButton
                value={displayValue("planet", c.p2)}
                onPress={() =>
                  openSelection(
                    "planet",
                    c.p2,
                    values =>
                      updateCategory(c.id, {
                        p2: values,
                      })
                  )
                }
              />
            </View>

          </View>
        )}

        {/* PLANETA */}
        {c.type === "Planeta" && (
          <View style={styles.parameterList}>

            <View style={styles.parameterRow}>
              <Text style={styles.parameterLabel}>
                PLANETA
              </Text>

              <PickerButton
                value={displayValue("planet", c.planet)}
                onPress={() =>
                  openSelection(
                    "planet",
                    c.planet,
                    values =>
                      updateCategory(c.id, {
                        planet: values,
                      })
                  )
                }
              />
            </View>

            {c.planet?.length ? (
              <>
                <View style={styles.parameterDivider} />

                <View style={styles.parameterRow}>
                  <Text style={styles.parameterLabel}>
                    SIGNO
                  </Text>

                  <PickerButton
                    value={displayValue("sign", c.sign)}
                    onPress={() =>
                      openSelection(
                        "sign",
                        c.sign,
                        values =>
                          updateCategory(c.id, {
                            sign: values,
                          })
                      )
                    }
                  />
                </View>

                <View style={styles.parameterDivider} />

                <View style={styles.parameterRow}>
                  <Text style={styles.parameterLabel}>
                    CASA
                  </Text>

                  <PickerButton
                    value={displayValue("house", c.house)}
                    onPress={() =>
                      openSelection(
                        "house",
                        c.house,
                        values =>
                          updateCategory(c.id, {
                            house: values,
                          })
                      )
                    }
                  />
                </View>
              </>
            ) : null}

          </View>
        )}

        {/* CASA */}
        {c.type === "Casa" && (
          <View style={styles.parameterList}>

            <View style={styles.parameterRow}>
              <Text style={styles.parameterLabel}>
                CASA
              </Text>

              <PickerButton
                value={displayValue("house", c.house)}
                onPress={() =>
                  openSelection(
                    "house",
                    c.house,
                    values =>
                      updateCategory(c.id, {
                        house: values,
                      })
                  )
                }
              />
            </View>

            {c.house?.length ? (
              <>
                <View style={styles.parameterDivider} />

                <View style={styles.parameterRow}>
                  <Text style={styles.parameterLabel}>
                    SIGNO
                  </Text>

                  <PickerButton
                    value={displayValue("sign", c.sign)}
                    onPress={() =>
                      openSelection(
                        "sign",
                        c.sign,
                        values =>
                          updateCategory(c.id, {
                            sign: values,
                          })
                      )
                    }
                  />
                </View>
              </>
            ) : null}

          </View>
        )}

        {/* AÇÕES */}
        {c.type && (
          <View style={styles.editActions}>

            <TouchableOpacity
              style={styles.cancelEditButton}
              onPress={() => cancelEdit(c.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelEditText}>
                Cancelar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmEditButton}
              onPress={() => saveCategory(c.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.confirmEditText}>
                Confirmar
              </Text>
            </TouchableOpacity>

          </View>
        )}

      </View>
    );
  }

  function categoryToCode(c: Category) {

    /* ASPECTO */
    if (c.type === "Aspecto") {
      const p1Values = normalizeSelection(c.p1);
      const p2Values = normalizeSelection(c.p2);
      const aspectValues = normalizeSelection(c.aspect);

      const p1 = PLANET_IDS[p1Values[0] || ""];
      const p2 = PLANET_IDS[p2Values[0] || ""];

      const ordered = [p1, p2].sort();

      return [
        "AP",
        ASPECT_IDS[aspectValues[0] || ""],
        "PL",
        ordered[0],
        "PL",
        ordered[1],
      ].join("");
    }

    /* PLANETA */
    if (c.type === "Planeta") {
      const planetValues = normalizeSelection(c.planet);
      const signValues = normalizeSelection(c.sign);
      const houseValues = normalizeSelection(c.house);

      let code = `PL${PLANET_IDS[planetValues[0] || ""]}`;

      if (signValues.length) {
        code += `SG${SIGN_IDS[signValues[0]]}`;
      }

      if (houseValues.length) {
        code += `CS${String(houseValues[0]).padStart(2, "0")}`;
      }

      return code;
    }

    /* CASA */
    if (c.type === "Casa") {
      const houseValues = normalizeSelection(c.house);
      const signValues = normalizeSelection(c.sign);

      let code = `CS${String(houseValues[0]).padStart(2, "0")}`;

      if (signValues.length) {
        code += `SG${SIGN_IDS[signValues[0]]}`;
      }

      return code;
    }

    return "";
  }

function codeToCategory(code: string): Partial<Category> {

  /* ASPECTO */
  if (code.startsWith("AP")) {

    return {
      type: "Aspecto",
      aspect: [getAspectById(code.slice(2, 4))!],
      p1: [getPlanetById(code.slice(6, 8))!],
      p2: [getPlanetById(code.slice(10, 12))!],
    };
  }

  /* PLANETA */
  if (code.startsWith("PL")) {

    const result: Partial<Category> = {
      type: "Planeta",
      planet: [getPlanetById(code.slice(2, 4))!],
    };

    const sgIndex = code.indexOf("SG");
    const csIndex = code.indexOf("CS");

    if (sgIndex !== -1) {
      result.sign = [getSignById(code.slice(sgIndex + 2, sgIndex + 4))!];
    }

    if (csIndex !== -1) {
      result.house = [Number(code.slice(csIndex + 2, csIndex + 4))];
    }

    return result;
  }

  /* CASA */
  if (code.startsWith("CS")) {

    const result: Partial<Category> = {
      type: "Casa",
      house: [Number(code.slice(2, 4))],
    };

    const sgIndex = code.indexOf("SG");

    if (sgIndex !== -1) {
      result.sign = [getSignById(code.slice(sgIndex + 2, sgIndex + 4))!];
    }

    return result;
  }

  return {};
}

function getPlanetById(id: string) {
  return Object.entries(PLANET_IDS)
    .find(([_, value]) => value === id)?.[0];
}

function getSignById(id: string) {
  return Object.entries(SIGN_IDS)
    .find(([_, value]) => value === id)?.[0];
}

function getAspectById(id: string) {
  return Object.entries(ASPECT_IDS)
    .find(([_, value]) => value === id)?.[0];
}

  return (
    <View style={styles.safe} >
    
      <ScrollView
  style={{ flex: 1 }}
  contentContainerStyle={{
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 110 + insets.bottom,
  }}
>

        {categories.map(c => (
  <View key={c.id}>
    {c.editing
      ? renderEditMode(c)
      : renderViewMode(c)}
  </View>
))}


        <TouchableOpacity style={styles.addNew} onPress={addNewCategory}>
          <Text style={{ color: "#fff" }}>+ Nova Categoria</Text>
        </TouchableOpacity>


      </ScrollView>

      <View
  style={[
    styles.footer,
    {
      paddingBottom: Math.max(insets.bottom, 12),
    },
  ]}
>

  <TouchableOpacity
    style={styles.clearButton}
    onPress={() => setLocalCategories([])}
  >
    <Text style={styles.clearButtonText}>
      Limpar Tudo
    </Text>
  </TouchableOpacity>

  <TouchableOpacity
  style={styles.saveButton}
  onPress={() => {
    const serialized = categories
      .filter(c => !c.editing)
      .flatMap(expandCategory);

    const uniqueSerialized = [...new Set(serialized)];

    if (uniqueSerialized.length > MAX_CATEGORIES) {
      showErrorToast(
        "Não foi possível salvar!",
        `Você não pode salvar mais de ${MAX_CATEGORIES} categorias. Atualmente existem ${uniqueSerialized.length} categorias.`
      );

      return;
    }

    saveCategories(source, uniqueSerialized);
    navigation.goBack();
  }}
>
  <Text style={styles.saveButtonText}>
    Salvar
  </Text>
</TouchableOpacity>


</View>

      {/* MODAL DE SELEÇÃO MÚLTIPLA */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>

            <Text style={styles.modalTitle}>
              Selecione as opções
            </Text>

            <ScrollView style={styles.modalScroll}>
              {modalItems.map((item, i) => {
                const selected = modalSelected.includes(item.value);

                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.modalItem,
                      selected && styles.modalItemSelected,
                    ]}
                    onPress={() => {
                      const value = item.value;

                      if (value === ALL) {
                        const allValues = modalItems
                          .filter(option => option.value !== ALL)
                          .map(option => option.value);

                        const allSelected =
                          modalSelected.includes(ALL) ||
                          allValues.every(option =>
                            modalSelected.includes(option)
                          );

                        setModalSelected(
                          allSelected ? [] : [ALL, ...allValues]
                        );

                        return;
                      }

                      let next = modalSelected.filter(
                        selectedValue => selectedValue !== ALL
                      );

                      if (next.includes(value)) {
                        next = next.filter(
                          selectedValue => selectedValue !== value
                        );
                      } else {
                        next = [...next, value];
                      }

                      const allValues = modalItems
                        .filter(option => option.value !== ALL)
                        .map(option => option.value);

                      const allAreSelected =
                        allValues.length > 0 &&
                        allValues.every(option => next.includes(option));

                      setModalSelected(
                        allAreSelected
                          ? [ALL, ...allValues]
                          : next
                      );
                    }}
                  >
                    <View style={styles.modalItemLeft}>
                      <Icon
                        name={
                          selected
                            ? "check-box"
                            : "check-box-outline-blank"
                        }
                        size={22}
                        color={selected ? "#000" : "#777"}
                      />

                      <Text
                        style={[
                          styles.modalItemText,
                          selected && styles.modalItemTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={() => {
                  onSelect(modalSelected);
                  setModalVisible(false);
                }}
              >
                <Text style={styles.modalConfirmText}>
                  Confirmar
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </Modal>
    </View>
  );
}

/* COMPONENT */

function PickerButton({ value, onPress }: any) {
  return (
    <TouchableOpacity
      style={styles.parameterButton}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text
        style={styles.parameterButtonText}
        numberOfLines={1}
      >
        {value || "Selecionar"}
      </Text>

      <Icon
        name="chevron-right"
        size={20}
        color="#777"
      />
    </TouchableOpacity>
  );
}

/* STYLE */

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#fff",
  },

  actions: {
    flexDirection: "row",
    marginLeft: "auto",
    gap: 10,
  },

  addNew: {
    backgroundColor: "#000",
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 10,
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    marginBottom: 10,
  },

  /* ---------------- MODAL ---------------- */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },

  modalContent: {
    backgroundColor: "#fff",
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "75%",
  },

  modalTitle: {
    color: "#000",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
  },

  modalScroll: {
    width: "100%",
  },

  modalItem: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderColor: "#eee",
    justifyContent: "center",
  },

  modalItemSelected: {
    backgroundColor: "#f2f2f2",
  },

  modalItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  modalItemText: {
    color: "#333",
    fontSize: 14,
  },

  modalItemTextSelected: {
    color: "#000",
    fontWeight: "600",
  },

  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },

  modalCancelButton: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },

  modalCancelText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "600",
  },

  modalConfirmButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },

  modalConfirmText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },


  /* ---------------- CATEGORIAS SALVAS ---------------- */

  savedItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#000",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    flexWrap: "wrap",
    minHeight: 60,
    justifyContent: "space-between",
    alignContent: "center",
  },

  savedText: {
    color: "#000",
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },

  /* ---------------- EDIÇÃO ---------------- */

  editingItem: {
    backgroundColor: "#444",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    width: "100%",
  },

  typeTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 8,
  },

  typeButtons: {
    flexDirection: "row",
    gap: 6,
    width: "100%",
  },

  typeButton: {
    flex: 1,
    backgroundColor: "#222",
    borderRadius: 6,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
  },

  typeButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },

  /* ---------------- PARÂMETROS ---------------- */

  parameterList: {
    width: "100%",
  },

  parameterRow: {
    width: "100%",
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
  },

  parameterLabel: {
    width: "30%",
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },

  parameterButton: {
    flex: 1,
    minHeight: 36,
    backgroundColor: "#222",
    borderRadius: 6,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  parameterButtonText: {
    flex: 1,
    color: "#fff",
    fontSize: 13,
    marginRight: 6,
  },

  parameterDivider: {
    height: 1,
    width: "100%",
    backgroundColor: "#666",
  },

  /* ---------------- AÇÕES DA EDIÇÃO ---------------- */

  editActions: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },

  cancelEditButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: "#333",
    alignItems: "center",
    justifyContent: "center",
  },

  cancelEditText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
  },

  confirmEditButton: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: "#222",
    alignItems: "center",
    justifyContent: "center",
  },

  confirmEditText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },

  /* ---------------- RODAPÉ ---------------- */

  footer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e5e5",
    gap: 10,
  },

  clearButton: {
    flex: 1,
    height: 52,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },

  clearButtonText: {
    color: "#000",
    fontSize: 15,
    fontWeight: "600",
  },

  saveButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },

  saveButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
});