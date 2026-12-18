import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Platform,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

interface ImageCarouselProps {
  videoId: string;

  /** retorna a thumbnail selecionada (se falhou => "") */
  onSelect?: (url: string) => void;

  /**
   * true  -> ocupa todo o espaço que o pai der (flex: 1) e ajusta o
   *          tamanho das thumbs para caberem na largura E na altura.
   * false -> só considera a largura disponível (altura = 16:9).
   */
  fill?: boolean;
}

interface CarouselItem {
  label: string;
  url: string;
}

const IS_WEB = Platform.OS === "web";

const GAP = 12;
const ARROW_W = 36;
const FOOTER_H = 28;
const NATIVE_PEEK = 32; // sobra à direita no celular, indicando que dá pra rolar
const MAX_CARD_W = 360;

const YOUTUBE_RESOLUTIONS = [
  { label: "MAXRES", file: "maxresdefault.jpg" },
  { label: "SD", file: "sddefault.jpg" },
  { label: "HQ", file: "hqdefault.jpg" },
  { label: "MQ", file: "mqdefault.jpg" },
  { label: "DEFAULT", file: "default.jpg" },
];

const createYoutubeThumbs = (videoId: string): CarouselItem[] =>
  YOUTUBE_RESOLUTIONS.map((r) => ({
    label: r.label,
    url: `https://img.youtube.com/vi/${videoId}/${r.file}`,
  }));

const ImageCarousel: React.FC<ImageCarouselProps> = ({
  videoId,
  onSelect,
  fill = false,
}) => {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [status, setStatus] = useState<Record<number, boolean>>({});

  const [scrollX, setScrollX] = useState(0);
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const carouselImages = useMemo(() => createYoutubeThumbs(videoId), [videoId]);
  const currentImage = carouselImages[currentIndex];

  useEffect(() => {
    setStatus((p) => (Object.keys(p).length ? {} : p));
  }, [videoId]);

  /* retorna a thumb selecionada (só se carregou) */
  useEffect(() => {
    if (!currentImage) return;
    onSelect?.(status[currentIndex] ? currentImage.url : "");
  }, [currentIndex, currentImage, status, onSelect]);

  /* =========================
     TAMANHO RESPONSIVO
  ========================= */

  const arrowsW = IS_WEB ? ARROW_W * 2 : 0;
  const availW = Math.max(box.w - arrowsW, 0);
  const maxCardW = Math.max(availW - (IS_WEB ? 0 : NATIVE_PEEK), 0);

  let cardW: number;
  if (fill && box.h > 0) {
    const wantH = Math.max(box.h - FOOTER_H, 50);
    cardW = Math.min((wantH * 16) / 9, maxCardW);
  } else {
    cardW = Math.min(maxCardW, MAX_CARD_W);
  }
  cardW = Math.max(Math.floor(cardW), 0);
  const cardH = Math.round((cardW * 9) / 16);
  const step = cardW + GAP;

  /* =========================
     SETAS (web)
  ========================= */

  const canLeft = scrollX > 1;
  const canRight = scrollX + viewW < contentW - 1;

  const scrollByStep = (dir: -1 | 1) => {
    const target = Math.max(
      0,
      Math.min(scrollX + dir * step, Math.max(contentW - viewW, 0))
    );
    scrollRef.current?.scrollTo({ x: target, animated: true });
  };

  /* No celular, a thumb ativa acompanha o scroll */
  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (IS_WEB || step <= 0) return;
    const idx = Math.round(e.nativeEvent.contentOffset.x / step);
    setCurrentIndex(Math.max(0, Math.min(idx, carouselImages.length - 1)));
  };

  const renderArrow = (dir: -1 | 1) => {
    const enabled = dir === -1 ? canLeft : canRight;
    return (
      <TouchableOpacity
        style={[styles.arrow, !enabled && styles.arrowDisabled]}
        onPress={() => scrollByStep(dir)}
        disabled={!enabled}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons
          name={dir === -1 ? "chevron-left" : "chevron-right"}
          size={26}
          color="#111"
        />
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[styles.container, fill && styles.containerFill]}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setBox((prev) =>
          Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1 ? prev : { w, h }
        );
      }}
    >
      {box.w > 0 && cardW > 0 && (
        <>
          <View style={[styles.row, { height: cardH }]}>
            {IS_WEB && renderArrow(-1)}

            <ScrollView
              ref={scrollRef}
              horizontal
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              snapToInterval={IS_WEB ? undefined : step}
              decelerationRate={IS_WEB ? undefined : "fast"}
              onScroll={(e) => setScrollX(e.nativeEvent.contentOffset.x)}
              onLayout={(e) => setViewW(e.nativeEvent.layout.width)}
              onContentSizeChange={(w) => setContentW(w)}
              onMomentumScrollEnd={onMomentumEnd}
            >
              {carouselImages.map((item, index) => {
                const active = index === currentIndex;
                const failed = status[index] === false;
                const loaded = status[index] === true;

                return (
                  <TouchableOpacity
                    key={item.label}
                    activeOpacity={0.85}
                    onPress={() => setCurrentIndex(index)}
                    style={[
                      styles.card,
                      {
                        width: cardW,
                        height: cardH,
                        marginRight: index === carouselImages.length - 1 ? 0 : GAP,
                        borderColor: active ? "#111" : "transparent",
                        backgroundColor: !videoId || failed ? "#bdbdbd" : "#111",
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: item.url }}
                      style={styles.image}
                      resizeMode="cover"
                      onLoad={() => setStatus((p) => (p[index] === true ? p : { ...p, [index]: true }))}
                      onError={() => setStatus((p) => (p[index] === false ? p : { ...p, [index]: false }))}
                    />

                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.label}</Text>
                    </View>

                    {!!videoId && loaded && (
                      <View style={styles.successBadge}>
                        <Text style={styles.statusText}>OK</Text>
                      </View>
                    )}

                    {!!videoId && failed && (
                      <View style={styles.errorBadge}>
                        <Text style={styles.statusText}>FALHOU</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {IS_WEB && renderArrow(1)}
          </View>

          <View style={styles.footer}>
            <Text style={styles.counter}>
              {currentIndex + 1}/{carouselImages.length} · {currentImage?.label}
            </Text>
          </View>
        </>
      )}
    </View>
  );
};

export default ImageCarousel;

const styles = StyleSheet.create({
  container: { alignSelf: "stretch" },
  containerFill: { flex: 1, minHeight: 0, justifyContent: "center" },

  row: { flexDirection: "row", alignItems: "center" },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: "center", alignItems: "center" },

  arrow: {
    width: ARROW_W,
    height: ARROW_W,
    borderRadius: ARROW_W / 2,
    backgroundColor: "#f1f1f1",
    justifyContent: "center",
    alignItems: "center",
  },
  arrowDisabled: { opacity: 0.3 },

  card: {
    borderRadius: 14,
    borderWidth: 3,
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },

  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(0,0,0,0.75)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { color: "#fff", fontWeight: "700", fontSize: 11 },

  successBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "#16a34a",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  errorBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "#8B1A1A",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: { color: "#fff", fontWeight: "700", fontSize: 11 },

  footer: { height: FOOTER_H, justifyContent: "center", alignItems: "center" },
  counter: { fontSize: 13, fontWeight: "700" },
});
