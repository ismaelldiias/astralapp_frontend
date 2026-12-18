
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";

import Checkbox from "expo-checkbox";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";



import ListItem, {
  UserType,
} from "../components/ListItem";

import {
  adminGetUsers,
  adminActivateUsers,
  adminDeactivateUsers,
  AdminUserListItem,
} from "../services/userService";

import { showErrorToast, showSuccessToast, showWarningToast } from "../utils/toast";

export interface User {
  id: string;
  nickname: string;
  email: string;
  type: UserType;
  status: boolean;
  groups: string[];
}

const FILTERS = [
  "Todos",
  "Ativos",
  "Inativos",
  "Comum",
  "Astrólogo",
  "Admin",
];

export default function GerenciaScreen() {
  const navigation = useNavigation<any>();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");

  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);

  const [selectionMode, setSelectionMode] =
    useState(false);

  const [selectedUsers, setSelectedUsers] =
    useState<string[]>([]);

  // Buscar usuários ao entrar na tela
  const loadUsers = async () => {
    try {
        setLoading(true);
        setError(false);

        const response = await adminGetUsers();

        if (!response.success) {
        setError(true);
        return;
        }

        const mappedUsers: User[] = response.data.map(
        (user: AdminUserListItem) => ({
            id: user._id,
            nickname: user.nickname || "Sem nickname",
            email: user.email,
            type:
            user.role === "admin"
                ? "Admin"
                : user.role === "astrologer"
                ? "Astrólogo"
                : "Comum",
            status: user.isActive,
            groups: user.groups || [],
        })
        );

        setUsers(mappedUsers);

    } catch (err) {
        console.error("Erro ao buscar usuários:", err);
        setError(true);
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (selectedUsers.length === 0) {
      setSelectionMode(false);
    }
  }, [selectedUsers]);

  useLayoutEffect(() => {
    if (!selectionMode) {
      navigation.setOptions({
        title: "Usuários",
        headerLeft: undefined,
      });
    } else {
      navigation.setOptions({
        title: `${selectedUsers.length} selecionado(s)`,

        headerLeft: () => (
          <TouchableOpacity
            style={styles.headerCloseButton}
            onPress={() => {
              setSelectionMode(false);
              setSelectedUsers([]);
            }}
          >
            <Ionicons
              name="close"
              size={25}
              color="black"
            />
          </TouchableOpacity>
        ),
      });
    }
  }, [
    navigation,
    selectionMode,
    selectedUsers,
  ]);

  // Busca e filtros
  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return users.filter((u) => {
        const matchesSearch =
        u.nickname?.toLowerCase().includes(normalizedSearch) ||
        u.email?.toLowerCase().includes(normalizedSearch);

        const matchesStatus =
        statusFilter === null ||
        (statusFilter === "Ativos" && u.status === true) ||
        (statusFilter === "Inativos" && u.status === false);

        const matchesType =
        typeFilter === null || u.type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
    });
  }, [users, search, statusFilter, typeFilter]);

  // Selecionar / desmarcar usuário
  const toggleUser = (id: string) => {
    setSelectedUsers((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  // Pressionar e segurar
  const onLongPress = (id: string) => {
    if (!selectionMode) {
      setSelectionMode(true);
      setSelectedUsers([id]);
    }
  };

  // Clique no usuário
  const onPress = (id: string) => {
    if (selectionMode) {
      toggleUser(id);
      return;
    }

    navigation.navigate("UserProfile", {
      mode: "admin",
      userId: id,
    });
  };

  // Seleção de todos
  const allSelected =
    filteredUsers.length > 0 &&
    filteredUsers.every((u) =>
      selectedUsers.includes(u.id)
    );

  const toggleAll = () => {
    if (allSelected) {
      setSelectedUsers((prev) =>
        prev.filter(
          (id) =>
            !filteredUsers.some((u) => u.id === id)
        )
      );
    } else {
      setSelectedUsers((prev) => [
        ...new Set([
          ...prev,
          ...filteredUsers.map((u) => u.id),
        ]),
      ]);
    }
  };

  const handleCopyEmails = async () => {
    const emails = users
      .filter((user) => selectedUsers.includes(user.id))
      .map((user) => user.email?.trim())
      .filter((email): email is string => !!email);

    if (emails.length === 0) {
      showWarningToast("Nenhum e-mail disponível para copiar.");
      return;
    }

    try {
      await Clipboard.setStringAsync(emails.join("; "));

      showSuccessToast(
        emails.length === 1
          ? "E-mail copiado com sucesso!"
          : `${emails.length} e-mails copiados com sucesso!`
      );
    } catch {
      showErrorToast("Não foi possível copiar os e-mails.");
    }
  };

  return (
    <View style={styles.container}>

      {/* Pesquisa */}
      <TextInput
        placeholder="Pesquisar nickname ou e-mail"
        placeholderTextColor="#999"
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />

      {/* Filtros */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersScroll}
        contentContainerStyle={styles.filtersContent}
        >
        {FILTERS.map((item) => {
            const selected =
            item === "Todos"
                ? statusFilter === null && typeFilter === null
                : item === "Ativos" || item === "Inativos"
                ? statusFilter === item
                : typeFilter === item;

            return (
            <TouchableOpacity
                key={item}
                style={[
                styles.filter,
                selected && styles.filterSelected,
                ]}
                onPress={() => {
                if (item === "Todos") {
                    setStatusFilter(null);
                    setTypeFilter(null);
                } else if (
                    item === "Ativos" ||
                    item === "Inativos"
                ) {
                    setStatusFilter(
                    statusFilter === item ? null : item
                    );
                } else {
                    setTypeFilter(
                    typeFilter === item ? null : item
                    );
                }
                }}
            >
                <Text
                style={[
                    styles.filterText,
                    selected && styles.filterTextSelected,
                ]}
                >
                {item}
                </Text>
            </TouchableOpacity>
            );
        })}
      </ScrollView>

      {/* Barra de seleção */}
      {selectionMode && (
        <View style={styles.selectAll}>
          <View style={styles.selectAllLeft}>
            <Checkbox
              value={allSelected}
              onValueChange={toggleAll}
              color={allSelected ? "#6C5CE7" : undefined}
            />

            <Text style={styles.selectAllText}>
              Marcar todos ({filteredUsers.length})
            </Text>
          </View>

          <View style={styles.selectAllActions}>
            <TouchableOpacity
              onPress={handleCopyEmails}
              style={styles.actionButton}
              disabled={selectedUsers.length === 0}
            >
              <Ionicons
                name="mail-outline"
                size={21}
                color={selectedUsers.length > 0 ? "#6C5CE7" : "#999"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => alert("Mais ações")}
              style={styles.actionButton}
            >
              <Ionicons
                name="ellipsis-vertical"
                size={21}
                color="#333"
              />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Carregamento */}
      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator
            size="large"
            color="#6C5CE7"
          />
          <Text style={styles.emptyText}>
            Carregando usuários...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            Erro ao carregar usuários.
          </Text>

          <TouchableOpacity onPress={loadUsers}>
            <Text style={{ color: "#6C5CE7", marginTop: 10 }}>
              Tentar novamente
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ListItem
              variant="users"
              type={item.type}
              label={item.nickname}
              groups={item.groups}
              selectionMode={selectionMode}
              selected={selectedUsers.includes(item.id)}
              onPress={() => onPress(item.id)}
              onLongPress={() => onLongPress(item.id)}
              onToggle={() => toggleUser(item.id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="search-outline"
                size={32}
                color="#AAA"
              />

              <Text style={styles.emptyText}>
                Nenhum usuário encontrado
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
    paddingHorizontal: 12,
  },

  search: {
    backgroundColor: "white",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    height: 42,
    marginTop: 10,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: "#E1E1E1",
    fontSize: 14,
  },

  filtersScroll: {
    height: 38,
    flexGrow: 0,
    marginBottom: 3,
  },

  filtersContent: {
    height: 34,
    alignItems: "center",
    paddingRight: 5,
  },

  filter: {
    height: 32,
    paddingHorizontal: 13,
    borderRadius: 16,
    backgroundColor: "white",
    marginRight: 6,
    borderWidth: 1,
    borderColor: "#DDD",
    justifyContent: "center",
    alignItems: "center",
  },

  filterSelected: {
    backgroundColor: "#6C5CE7",
    borderColor: "#6C5CE7",
  },

  filterText: {
    color: "#555",
    fontSize: 12,
    fontWeight: "600",
  },

  filterTextSelected: {
    color: "white",
  },

  selectAll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 7,
    marginBottom: 3,
    minHeight: 32,
  },

  selectAllLeft: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 11,
  },

  selectAllText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#444",
  },

  selectAllActions: {
    flexDirection: "row",
    alignItems: "center",
  },

  actionButton: {
    padding: 5,
    marginLeft: 5,
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingTop: 5,
    paddingBottom: 15,
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 50,
  },

  emptyText: {
    marginTop: 8,
    color: "#999",
    fontSize: 14,
  },

  headerCloseButton: {
    marginLeft: 14,
  },

  detailsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  detailsNickname: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 15,
  },

  detailsItem: {
    marginTop: 10,
  },
});
