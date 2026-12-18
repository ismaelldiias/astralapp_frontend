import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  LayoutChangeEvent,
} from "react-native";
import Checkbox from "expo-checkbox";
import {
  AntDesign,
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5
} from "@expo/vector-icons";

export type UserType = "Comum" | "Astrólogo" | "Admin";
export type PostType = "video" | "article";

export type ListItemVariant =
  | "users"
  | "posts"
  | "catalogs"
  | "courses"
  | "groups";

interface BaseListItemProps {
  /** Título principal exibido no item. */
  label: string;
  /** Ações executadas pela Screen que utiliza o componente. */
  onPress: () => void;
  onLongPress?: () => void;
  /** Mantido para compatibilidade caso alguma Screen use a barra colorida. */
  bottomColor?: string;
  /** false esconde os chips (grupos, categoria, contagem). Padrão: true. */
  showMeta?: boolean;
  /** false esconde a seta ">" (item não navegável). Padrão: true. */
  showChevron?: boolean;
  /** true mostra um olho ao lado do item (ex.: post já visto no curso). */
  viewed?: boolean;
}

interface SelectableProps {
  /** Propriedades de seleção, usadas somente em users e posts. */
  selectionMode?: boolean;
  selected?: boolean;
  onToggle?: () => void;
}

export type ListItemProps = BaseListItemProps &
  (
    | ({
        variant: "users";
        type: UserType;
        groups?: string[];
      } & SelectableProps)
    | ({
        variant: "posts";
        type: PostType;
        groups?: string[];
      } & SelectableProps)
    | {
        variant: "catalogs";
        category: string;
        groups?: string[];
      }
    | {
        variant: "courses" | "groups";
        count: number;
      }
  );

type MetaIcon =
  | {
      library: "ion";
      name: keyof typeof Ionicons.glyphMap;
    }
  | {
      library: "material";
      name: keyof typeof MaterialCommunityIcons.glyphMap;
    }
  | {
      library: "ant";
      name: keyof typeof AntDesign.glyphMap;
    }
  | {
      library: "awesome";
      name: keyof typeof FontAwesome5.glyphMap;
    };

interface MetaItem {
  key: string;
  label: string;
  icon: MetaIcon;
}

const META_GAP = 4;
const GROUP_ICON: MetaIcon = {
  library: "ion",
  name: "people-outline",
};

const USER_ICONS: Record<
  UserType,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  Comum: "account",
  Astrólogo: "telescope",
  Admin: "shield-account",
};

const POST_ICONS: Record<
  PostType,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  video: "play-circle-outline",
  article: "file-document-outline",
};

function cleanGroups(groups?: string[]): string[] {
  const cleaned = (groups ?? [])
    .map((group) => group?.trim())
    .filter((group): group is string => Boolean(group));

  return cleaned.length > 0 ? cleaned : ["Público"];
}

function getMetaItems(props: ListItemProps): MetaItem[] {
  if (props.variant === "users" || props.variant === "posts") {
    return cleanGroups(props.groups).map((group, index) => ({
      key: `group-${index}-${group}`,
      label: group,
      icon: GROUP_ICON,
    }));
  }

  if (props.variant === "catalogs") {
    const items: MetaItem[] = [];
    const category = props.category.trim();

    // A categoria sempre vem antes dos grupos e também entra no cálculo
    // de largura usado para decidir quantos chips e o +N serão exibidos.
    if (category) {
      items.push({
        key: "catalog-category",
        label: category,
        icon: { library: "ant", name: "tag" },
      });
    }

    cleanGroups(props.groups).forEach((group, index) => {
      items.push({
        key: `catalog-group-${index}-${group}`,
        label: group,
        icon: GROUP_ICON,
      });
    });

    return items;
  }

  const count = Math.max(0, Math.floor(props.count));

  if (props.variant === "courses") {
    return [
      {
        key: "post-count",
        label: `${count} ${count === 1 ? "post" : "posts"}`,
        icon: { library: "material", name: "file-document-outline" },
      },
    ];
  }

  return [
    {
      key: "user-count",
      label: `${count} ${count === 1 ? "usuário" : "usuários"}`,
      icon: { library: "material", name: "account-outline" },
    },
  ];
}

/** Estima a largura de um chip, incluindo ícone, espaçamentos e padding. */
function estimateChipWidth(item: MetaItem): number {
  const estimatedTextWidth = item.label.length * 5.6;
  const iconAndGap = 11 + 4;
  const horizontalPadding = 14;
  return estimatedTextWidth + iconAndGap + horizontalPadding;
}

function estimateMoreWidth(hiddenCount: number): number {
  return `+${hiddenCount}`.length * 5.6 + 12;
}

function getVisibleMetaItems(
  items: MetaItem[],
  availableWidth: number
): { visible: MetaItem[]; remaining: number } {
  if (items.length === 0) {
    return { visible: [], remaining: 0 };
  }

  // Antes do primeiro onLayout, mostra todos; o cálculo é refeito assim
  // que a largura real disponível for conhecida.
  if (availableWidth <= 0) {
    return { visible: items, remaining: 0 };
  }

  // Tenta exibir o maior número de chips possível, reservando espaço para +N.
  // Em catalogs, categoria e grupos já estão juntos na mesma lista ordenada.
  for (let visibleCount = items.length; visibleCount >= 0; visibleCount--) {
    const remaining = items.length - visibleCount;
    const chipsWidth = items
      .slice(0, visibleCount)
      .reduce((total, item) => total + estimateChipWidth(item), 0);
    const gapsWidth = Math.max(0, visibleCount - 1) * META_GAP;
    const moreWidth =
      remaining > 0 ? META_GAP + estimateMoreWidth(remaining) : 0;

    if (chipsWidth + gapsWidth + moreWidth <= availableWidth) {
      return {
        visible: items.slice(0, visibleCount),
        remaining,
      };
    }
  }

  // Caso nem o primeiro chip caiba, mantém o indicador de itens ocultos.
  return { visible: [], remaining: items.length };
}

function MetaIconView({ icon }: { icon: MetaIcon }) {
  if (icon.library === "ion") {
    return <Ionicons name={icon.name} size={11} color="#6C5CE7" style={styles.metaIcon} />;
  }

  if (icon.library === "ant") {
    return <AntDesign name={icon.name} size={11} color="#6C5CE7" style={styles.metaIcon} />;
  }

  if (icon.library === "awesome") {
    return <FontAwesome5 name={icon.name} size={11} color="#6C5CE7" style={styles.metaIcon} />;
  }

  return (
    <MaterialCommunityIcons
      name={icon.name}
      size={11}
      color="#6C5CE7"
      style={styles.metaIcon}
    />
  );
}

export default function ListItem(props: ListItemProps) {
  const [itemInfoWidth, setItemInfoWidth] = useState(0);

  const metaItems = props.showMeta === false ? [] : getMetaItems(props);
  const { visible, remaining } = getVisibleMetaItems(
    metaItems,
    itemInfoWidth
  );

  const isSelectableVariant =
    props.variant === "users" || props.variant === "posts";
  const selectionProps = isSelectableVariant ? props : undefined;
  const showCheckbox = Boolean(
    selectionProps?.selectionMode && selectionProps.onToggle
  );
  const isSelected = Boolean(selectionProps?.selected);

  const handleInfoLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setItemInfoWidth((currentWidth) =>
      Math.abs(currentWidth - nextWidth) > 1 ? nextWidth : currentWidth
    );
  };

  const renderMainIcon = () => {
    if (props.variant === "users") {
      return (
        <MaterialCommunityIcons
          name={USER_ICONS[props.type]}
          size={28}
          color="#000"
        />
      );
    }

    if (props.variant === "posts") {
      return (
        <MaterialCommunityIcons
          name={POST_ICONS[props.type]}
          size={28}
          color="#000"
        />
      );
    }

    if (props.variant === "catalogs") {
      return <AntDesign name="product" size={23} color="#222" />;
    }

    if (props.variant === "groups") {
      return <Ionicons name="people-outline" size={25} color="#000" />;
    }

    return (
      <FontAwesome5
        name="graduation-cap"
        size={28}
        color="#000"
      />
    );
  };

  return (
    <Pressable
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      delayLongPress={500}
      style={({ pressed }: { pressed: boolean }) => [
        styles.card,
        isSelected && styles.cardSelected,
        pressed && styles.cardPressed,
      ]}
    >
      {showCheckbox && (
        <Checkbox
          style={styles.checkbox}
          value={isSelected}
          onValueChange={selectionProps?.onToggle}
          color={isSelected ? "#6C5CE7" : undefined}
        />
      )}

      <View style={styles.iconContainer}>{renderMainIcon()}</View>

      <View style={styles.itemInfo} onLayout={handleInfoLayout}>
        <Text style={styles.label} numberOfLines={1} ellipsizeMode="tail">
          {props.label}
        </Text>

        {metaItems.length > 0 && (
          <View style={styles.metaRow}>
            {visible.map((item, index) => (
              <View
                key={item.key}
                style={[
                  styles.metaPill,
                  index < visible.length - 1 && styles.metaPillSpacing,
                ]}
              >
                <MetaIconView icon={item.icon} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {item.label}
                </Text>
              </View>
            ))}

            {remaining > 0 && (
              <View
                style={[
                  styles.morePill,
                  visible.length > 0 && styles.morePillSpacing,
                ]}
              >
                <Text style={styles.moreText}>+{remaining}</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {props.viewed && (
        <Ionicons
          name="eye"
          size={18}
          color="#6C5CE7"
          style={styles.viewedIcon}
        />
      )}

      {!showCheckbox && props.showChevron !== false && (
        <MaterialCommunityIcons
          name="chevron-right"
          size={20}
          color="#B5B5B5"
          style={styles.chevron}
        />
      )}

      {props.bottomColor && (
        <View
          style={[styles.bottomColor, { backgroundColor: props.bottomColor }]}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "white",
    borderRadius: 11,
    minHeight: 62,
    paddingVertical: 7,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    overflow: "hidden",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cardSelected: {
    backgroundColor: "#F8F6FF",
    borderWidth: 1,
    borderColor: "#DCD5FF",
  },
  cardPressed: {
    opacity: 0.75,
  },
  checkbox: {
    marginRight: 9,
  },
  iconContainer: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  label: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    color: "#252525",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    width: "100%",
    overflow: "hidden",
  },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#F0ECFF",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    flexShrink: 0,
    maxWidth: "100%",
  },
  metaPillSpacing: {
    marginRight: META_GAP,
  },
  metaIcon: {
    marginRight: 4,
  },
  metaText: {
    fontSize: 10,
    lineHeight: 14,
    color: "#6C5CE7",
    fontWeight: "500",
    flexShrink: 0,
  },
  morePill: {
    backgroundColor: "#E3DEFF",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexShrink: 0,
  },
  morePillSpacing: {
    marginLeft: META_GAP,
  },
  moreText: {
    fontSize: 10,
    lineHeight: 14,
    color: "#6C5CE7",
    fontWeight: "700",
  },
  chevron: {
    marginLeft: 5,
  },
  bottomColor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
  },
  viewedIcon: {
  marginLeft: 6,
},
});
