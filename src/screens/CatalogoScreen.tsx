import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import productApi from '../services/productService';

import { useTheme } from '../contexts/ThemeContext';

const AUTO_REFRESH_INTERVAL = 60_000;
const GALLERY_GAP = 10;
const GALLERY_PADDING = 8;

/** Estrutura retornada pelo endpoint de produtos do catálogo. */
export interface CatalogoItem {
  _id: string;
  type: string;
  title: string;
  description: string;
  link_thumbnail: string;
  priceText?: string;
  buttonText: string;
  buttonLink: string;
}

function ordenarCatalogo(lista: CatalogoItem[]): CatalogoItem[] {
  return [...lista].sort((a, b) => {
    const categoria = a.type.localeCompare(b.type, 'pt-BR', {
      sensitivity: 'base',
    });

    if (categoria !== 0) return categoria;

    return a.title.localeCompare(b.title, 'pt-BR', {
      sensitivity: 'base',
    });
  });
}

export default function CatalogoScreen() {

  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width, height } = useWindowDimensions();

  const isWide = width >= 850;
  const horizontalPadding = isWide ? 24 : 16;

  const [itensCatalogo, setItensCatalogo] = useState<CatalogoItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<CatalogoItem | null>(null);
  const [visible, setVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState('Todos');

  const [carregando, setCarregando] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState(false);
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState<Date | null>(null);

  const ocupadoRef = useRef(false);
  const mountedRef = useRef(true);
  const galleryRef = useRef<FlatList<CatalogoItem>>(null);

  const [galleryViewportWidth, setGalleryViewportWidth] = useState(0);
  const [showcaseSize, setShowcaseSize] = useState({
    width: 0,
    height: 0,
  });

  // =====================================================
  // DIMENSÕES RESPONSIVAS DA GALERIA
  // =====================================================

  const contentWidth = Math.max(240, width - horizontalPadding * 2);

  const galleryAvailableWidth = Math.max(
    180,
    contentWidth - GALLERY_PADDING * 2,
  );

  const visibleThumbnailCount = isWide
    ? Math.max(
        5,
        Math.ceil(
          (galleryAvailableWidth + GALLERY_GAP) / (104 + GALLERY_GAP),
        ),
      )
    : Math.min(
        7,
        Math.max(
          3,
          Math.floor(
            (galleryAvailableWidth + GALLERY_GAP) / (82 + GALLERY_GAP),
          ),
        ),
      );

  const thumbnailWidth = Math.min(
    isWide ? 104 : 150,
    (galleryAvailableWidth -
      (visibleThumbnailCount - 1) * GALLERY_GAP) /
      visibleThumbnailCount,
  );

  const galleryHeight = isWide
    ? 148
    : Math.max(108, Math.min(126, thumbnailWidth + 18));

  // =====================================================
  // DIMENSÕES EFETIVAS DO SHOWCASE
  // =====================================================

  const effectiveShowcaseWidth = showcaseSize.width || contentWidth;

  const effectiveShowcaseHeight =
    showcaseSize.height ||
    Math.max(180, height - 58 - 34 - galleryHeight - 40);

  // =====================================================
  // CONTROLE DA EXIBIÇÃO DAS INFORMAÇÕES
  // =====================================================

  const showProductInfo =
    isWide &&
    effectiveShowcaseWidth >= 760 &&
    effectiveShowcaseHeight >= 300;

  // =====================================================
  // DIMENSÕES DA IMAGEM PRINCIPAL
  // =====================================================

  const imageSize = showProductInfo
    ? Math.max(
        220,
        Math.min(
          effectiveShowcaseHeight - 40,
          effectiveShowcaseWidth * 0.45,
          680,
        ),
      )
    : Math.max(
        180,
        Math.min(
          effectiveShowcaseHeight - 64,
          effectiveShowcaseWidth - 32,
          680,
        ),
      );

  // =====================================================
  // ORDENA OS PRODUTOS RECEBIDOS DA API
  // =====================================================

  const catalogoOrdenado = useMemo(
    () => ordenarCatalogo(itensCatalogo),
    [itensCatalogo],
  );

  // =====================================================
  // IDENTIFICA AUTOMATICAMENTE AS CATEGORIAS
  // =====================================================

  const categorias = useMemo(
    () => [
      'Todos',
      ...new Set(catalogoOrdenado.map(item => item.type)),
    ],
    [catalogoOrdenado],
  );

  // Se uma categoria desaparecer da API, volta para Todos.
  const categoriaEfetiva = categorias.includes(activeCategory)
    ? activeCategory
    : 'Todos';

  useEffect(() => {
    if (!categorias.includes(activeCategory)) {
      setActiveCategory('Todos');
    }
  }, [categorias, activeCategory]);

  // =====================================================
  // FILTRA OS PRODUTOS
  // =====================================================

  const produtosFiltrados = useMemo(() => {
    if (categoriaEfetiva === 'Todos') {
      return catalogoOrdenado;
    }

    return catalogoOrdenado.filter(
      item => item.type === categoriaEfetiva,
    );
  }, [catalogoOrdenado, categoriaEfetiva]);

  // =====================================================
  // IDENTIFICA O PRODUTO EM DESTAQUE
  // =====================================================

  const produtoAtual = useMemo(() => {
    if (!produtosFiltrados.length) return null;

    // O ID permite manter o produto selecionado mesmo após uma nova resposta da API.
    return (
      produtosFiltrados.find(item => item._id === selectedItem?._id) ??
      produtosFiltrados[0]
    );
  }, [produtosFiltrados, selectedItem]);

  // Atualiza os dados do produto selecionado com a versão mais recente da API.
  // Também escolhe um produto válido quando o item anterior deixa de existir.
  useEffect(() => {
    if (produtoAtual !== selectedItem) {
      setSelectedItem(produtoAtual);
    }
  }, [produtoAtual, selectedItem]);

  // =====================================================
  // CENTRALIZA A MINIATURA SELECIONADA
  // =====================================================

  useEffect(() => {
    if (!produtoAtual) return;
    if (galleryViewportWidth <= 0) return;
    if (!produtosFiltrados.length) return;

    const index = produtosFiltrados.findIndex(
      item => item._id === produtoAtual._id,
    );

    if (index < 0) return;

    const totalContentWidth =
      GALLERY_PADDING * 2 +
      produtosFiltrados.length * thumbnailWidth +
      Math.max(0, produtosFiltrados.length - 1) * GALLERY_GAP;

    const itemCenter =
      GALLERY_PADDING +
      index * (thumbnailWidth + GALLERY_GAP) +
      thumbnailWidth / 2;

    const desiredOffset = itemCenter - galleryViewportWidth / 2;

    const maxOffset = Math.max(
      0,
      totalContentWidth - galleryViewportWidth,
    );

    const finalOffset = Math.max(
      0,
      Math.min(maxOffset, desiredOffset),
    );

    galleryRef.current?.scrollToOffset({
      offset: finalOffset,
      animated: true,
    });
  }, [
    produtoAtual,
    produtosFiltrados,
    galleryViewportWidth,
    thumbnailWidth,
  ]);

  // =====================================================
  // BUSCA E ATUALIZA OS DADOS DA API
  // =====================================================

  const atualizarCatalogo = useCallback(async (manual = true) => {
    // Evita chamadas simultâneas (por exemplo, botão + atualização automática).
    if (ocupadoRef.current) return;

    ocupadoRef.current = true;

    if (manual && mountedRef.current) {
      setRefreshing(true);
    }

    if (mountedRef.current) {
      setErro(false);
    }

    try {
      const resposta = await productApi();

      if (!Array.isArray(resposta)) {
        throw new Error('Resposta inválida da API de produtos.');
      }

      if (!mountedRef.current) return;

      setItensCatalogo(resposta as CatalogoItem[]);
      setUltimaAtualizacao(new Date());
      setErro(false);
    } catch (error) {
      console.error('Erro ao atualizar o catálogo:', error);

      // Se já havia produtos carregados, eles continuam visíveis.
      if (mountedRef.current) {
        setErro(true);
      }
    } finally {
      ocupadoRef.current = false;

      if (mountedRef.current) {
        setRefreshing(false);
        setCarregando(false);
      }
    }
  }, []);

  // Primeira carga ao abrir a tela.
  useEffect(() => {
    mountedRef.current = true;
    void atualizarCatalogo(false);

    return () => {
      mountedRef.current = false;
    };
  }, [atualizarCatalogo]);

  // Sincroniza automaticamente a cada minuto e quando o app volta ao primeiro plano.
  useEffect(() => {
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void atualizarCatalogo(false);
      }
    }, AUTO_REFRESH_INTERVAL);

    const appStateSubscription = AppState.addEventListener(
      'change',
      nextAppState => {
        if (nextAppState === 'active') {
          void atualizarCatalogo(false);
        }
      },
    );

    return () => {
      clearInterval(interval);
      appStateSubscription.remove();
    };
  }, [atualizarCatalogo]);

  // =====================================================
  // ALTERA A CATEGORIA
  // =====================================================

  function selecionarCategoria(categoria: string) {
    setActiveCategory(categoria);

    const primeiroProduto =
      categoria === 'Todos'
        ? catalogoOrdenado[0]
        : catalogoOrdenado.find(item => item.type === categoria);

    setSelectedItem(primeiroProduto ?? null);
    setVisible(false);
  }

  // =====================================================
  // ALTERA O PRODUTO EM DESTAQUE
  // =====================================================

  function selecionarProduto(item: CatalogoItem) {
    setSelectedItem(item);
  }

  // =====================================================
  // LINKS
  // =====================================================

  function abrirLink(url: string) {
    if (!url) return;

    Linking.openURL(url).catch(() => {
      Alert.alert(
        'Não foi possível abrir o link',
        'Tente novamente mais tarde.',
      );
    });
  }

  // =====================================================
  // MODAL DE DETALHES
  // =====================================================

  function openItem(item: CatalogoItem) {
    setSelectedItem(item);
    setVisible(true);
  }

  function closeModal() {
    setVisible(false);
  }

  // =====================================================
  // RENDERIZA O SHOWCASE
  // =====================================================

  function renderShowcase() {
    if (carregando && !itensCatalogo.length) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6E46AE" />
        </View>
      );
    }

    if (!produtoAtual) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            {erro
              ? 'Não foi possível carregar o catálogo. Tente atualizar.'
              : 'Nenhum produto encontrado.'}
          </Text>
        </View>
      );
    }

    const indiceProduto = produtosFiltrados.findIndex(
      item => item._id === produtoAtual._id,
    );

    return (
      <View
        style={[
          styles.showcase,
          showProductInfo && styles.showcaseWide,
        ]}
      >
        {/* IMAGEM PRINCIPAL */}
        <TouchableOpacity
          activeOpacity={isWide ? 1 : 0.9}
          onPress={() => {
            if (!isWide) {
              openItem(produtoAtual);
            }
          }}
          style={[
            styles.mainImageContainer,
            isWide
              ? {
                  width: imageSize,
                  height: imageSize,
                  flexGrow: 0,
                  flexShrink: 0,
                }
              : styles.mainImageMobile,
          ]}
        >
          <Image
            source={{ uri: produtoAtual.link_thumbnail }}
            style={styles.mainImage}
            resizeMode="contain"
          />

          {!isWide && (
            <View style={styles.imageHint}>
              <Text style={styles.imageHintText}>Toque para detalhes</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* INFORMAÇÕES: SOMENTE QUANDO HÁ ESPAÇO */}
        {/* {showProductInfo && (
          <ScrollView
            style={styles.productInfo}
            contentContainerStyle={styles.productInfoContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.productCategory}>{produtoAtual.type}</Text>

            <Text style={styles.productTitle}>{produtoAtual.title}</Text>

            {!!produtoAtual.priceText && (
              <Text style={styles.productPrice}>
                {produtoAtual.priceText}
              </Text>
            )}

            {!!produtoAtual.description && (
              <Text style={styles.productDescription}>
                {produtoAtual.description}
              </Text>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.actionButton}
              onPress={() => abrirLink(produtoAtual.buttonLink)}
            >
              <Text style={styles.actionButtonText}>
                {produtoAtual.buttonText || 'Saiba mais'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.productCounter}>
              {indiceProduto + 1} / {produtosFiltrados.length} produtos
            </Text>
          </ScrollView>
        )} */}
        
        {/* INFORMAÇÕES DO PRODUTO */}
        {showProductInfo && (
          <View style={styles.productInfo}>

            {/* CABEÇALHO FIXO */}
            <View style={styles.productHeader}>
              <Text style={styles.productCategory}>
                {produtoAtual.type}
              </Text>

              <Text style={styles.productTitle}>
                {produtoAtual.title}
              </Text>
            </View>

            
{/* ÁREA FLEXÍVEL: PREÇO E DESCRIÇÃO */}
<View style={styles.productDetails}>

  {/* PREÇO: SÓ RESERVA ESPAÇO QUANDO EXISTE */}
  {!!produtoAtual.priceText && (
    <View style={styles.productPriceContainer}>
      <Text style={styles.productPrice}>
        {produtoAtual.priceText}
      </Text>
    </View>
  )}

  {/* DESCRIÇÃO */}
  <ScrollView
    style={styles.productDescriptionScroll}
    contentContainerStyle={styles.productDescriptionContent}
    showsVerticalScrollIndicator={true}
  >
    {!!produtoAtual.description && (
      <Text style={styles.productDescription}>
        {produtoAtual.description}
      </Text>
    )}
  </ScrollView>

</View>


            {/* RODAPÉ FIXO */}
            <View style={styles.productFooter}>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.actionButton}
                onPress={() => abrirLink(produtoAtual.buttonLink)}
              >
                <Text style={styles.actionButtonText}>
                  {produtoAtual.buttonText || 'Saiba mais'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.productCounter}>
                {String(indiceProduto + 1).padStart(2, '0')} / {produtosFiltrados.length}
              </Text>

            </View>

          </View>
        )}


        {/* TÍTULO: MOBILE OU QUANDO NÃO HÁ ESPAÇO PARA OS DETALHES */}
        {!showProductInfo && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              if (!isWide) {
                openItem(produtoAtual);
              }
            }}
            style={styles.mobileTitleContainer}
          >
            <Text
              style={styles.mobileProductTitle}
              numberOfLines={1}
            >
              {produtoAtual.title}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  // =====================================================
  // RENDERIZA AS MINIATURAS
  // =====================================================

  function renderThumbnail({ item }: { item: CatalogoItem }) {
    const selected = item._id === produtoAtual?._id;

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => selecionarProduto(item)}
        style={[
          styles.thumbnail,
          {
            width: thumbnailWidth,
            height: isWide ? 112 : thumbnailWidth,
          },
          selected && styles.thumbnailSelected,
        ]}
      >
        <View
          style={[
            styles.thumbnailImageContainer,
            {
              height: isWide ? 72 : thumbnailWidth - 10,
            },
          ]}
        >
          <Image
            source={{ uri: item.link_thumbnail }}
            style={styles.thumbnailImage}
            resizeMode="contain"
          />
        </View>

        {isWide && (
          <Text
            numberOfLines={1}
            style={[
              styles.thumbnailTitle,
              selected && styles.thumbnailTitleSelected,
            ]}
          >
            {item.title}
          </Text>
        )}
      </TouchableOpacity>
    );
  }

  // =====================================================
  // INTERFACE PRINCIPAL
  // =====================================================

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        {/* FILTROS DE CATEGORIA */}
        <View style={styles.categoryContainer}>
          <FlatList
            horizontal
            data={categorias}
            keyExtractor={item => item}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryContent}
            renderItem={({ item: categoria }) => {
              const selected = categoriaEfetiva === categoria;

              return (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => selecionarCategoria(categoria)}
                  style={[
                    styles.categoryButton,
                    selected && styles.categoryButtonSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      selected && styles.categoryTextSelected,
                    ]}
                  >
                    {categoria}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* STATUS DA API E ATUALIZAÇÃO MANUAL */}
        {/* <View style={styles.updateBar}>
          <View style={styles.updateInfo}>
            <Text style={styles.updateText}>
              Última atualização:{' '}
              {ultimaAtualizacao
                ? ultimaAtualizacao.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '—'}
            </Text>
            {erro && itensCatalogo.length > 0 && (
              <Text style={styles.errorText}>
                Não foi possível sincronizar. Exibindo os últimos dados carregados.
              </Text>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            disabled={refreshing || carregando}
            onPress={() => void atualizarCatalogo(true)}
            style={[
              styles.updateButton,
              (refreshing || carregando) && styles.updateButtonDisabled,
            ]}
          >
            <Text style={styles.updateButtonText}>
              {refreshing ? 'Atualizando...' : '↻ Atualizar'}
            </Text>
          </TouchableOpacity>
        </View> */}

        {/* SHOWCASE PRINCIPAL */}
        <View
          style={styles.showcaseArea}
          onLayout={event => {
            const {
              width: layoutWidth,
              height: layoutHeight,
            } = event.nativeEvent.layout;

            setShowcaseSize(current => {
              if (
                current.width === layoutWidth &&
                current.height === layoutHeight
              ) {
                return current;
              }

              return {
                width: layoutWidth,
                height: layoutHeight,
              };
            });
          }}
        >
          {renderShowcase()}
        </View>

        {/* GALERIA HORIZONTAL */}
        <View
          style={[
            styles.galleryContainer,
            { height: galleryHeight },
          ]}
        >
          {isWide && (
            <View style={styles.galleryHeader}>
              <Text style={styles.galleryTitle}>
                {categoriaEfetiva === 'Todos'
                  ? 'Todos os produtos'
                  : categoriaEfetiva}
              </Text>

              <Text style={styles.galleryCount}>
                {produtosFiltrados.length}{' '}
                {produtosFiltrados.length === 1 ? 'produto' : 'produtos'}
              </Text>
            </View>
          )}

          <View style={styles.galleryRow}>
            <FlatList
              ref={galleryRef}
              horizontal
              data={produtosFiltrados}
              keyExtractor={item => item._id}
              renderItem={renderThumbnail}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbnailList}
              ItemSeparatorComponent={() => (
                <View style={{ width: GALLERY_GAP }} />
              )}
              extraData={produtoAtual?._id}
              onLayout={event => {
                const nextWidth = event.nativeEvent.layout.width;

                setGalleryViewportWidth(current =>
                  current === nextWidth ? current : nextWidth,
                );
              }}
              scrollEventThrottle={16}
              removeClippedSubviews={false}
            />
          </View>
        </View>
      </View>

      {/* MODAL MOBILE COM DETALHES */}
      <Modal
        visible={visible && !isWide}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.overlay}
          onPress={closeModal}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.bottomSheet}
          >
            <View style={styles.handle} />

            {selectedItem && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalScrollContent}
              >
                <Image
                  source={{ uri: selectedItem.link_thumbnail }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />

                <Text style={styles.modalCategory}>
                  {selectedItem.type}
                </Text>

                <Text style={styles.modalTitle}>
                  {selectedItem.title}
                </Text>

                {!!selectedItem.priceText && (
                  <Text style={styles.modalPrice}>
                    {selectedItem.priceText}
                  </Text>
                )}

                {!!selectedItem.description && (
                  <Text style={styles.modalDescription}>
                    {selectedItem.description}
                  </Text>
                )}

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => abrirLink(selectedItem.buttonLink)}
                >
                  <Text style={styles.actionButtonText}>
                    {selectedItem.buttonText || 'Saiba mais'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// =====================================================
// ESTILOS
// =====================================================

const createStyles = (theme: any) =>
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    content: {
      flex: 1,
      width: '100%',
      paddingTop: 8,
      paddingBottom: 8,
    },

    // ===================================================
    // CATEGORIAS
    // ===================================================

    categoryContainer: {
      height: 58,
      minHeight: 58,
      justifyContent: 'center',
      flexShrink: 0,
      width: '100%',
    },

    categoryContent: {
      alignItems: 'center',
      gap: 9,
      paddingHorizontal: 2,
    },

    categoryButton: {
      paddingHorizontal: 17,
      paddingVertical: 9,
      borderRadius: 24,
      backgroundColor: theme.colors.surface,
    },

    categoryButtonSelected: {
      backgroundColor: theme.colors.primary,
    },

    categoryText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },

    categoryTextSelected: {
      color: '#FFFFFF',
    },

    // ===================================================
    // ATUALIZAÇÃO DA API
    // ===================================================

    updateBar: {
      minHeight: 30,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      marginBottom: 4,
      flexShrink: 0,
    },

    updateInfo: {
      flex: 1,
      minWidth: 0,
    },

    updateText: {
      fontSize: 10,
      color: theme.colors.textSecondary,
    },

    errorText: {
      fontSize: 10,
      color: theme.colors.error,
      marginTop: 2,
    },

    updateButton: {
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.primary,
      flexShrink: 0,
    },

    updateButtonDisabled: {
      opacity: 0.5,
    },

    updateButtonText: {
      fontSize: 11,
      fontWeight: '700',
      color: theme.colors.primary,
    },

    // ===================================================
    // SHOWCASE
    // ===================================================

    showcaseArea: {
      flex: 1,
      minHeight: 0,
      flexShrink: 1,
      width: '100%',
    },

    showcase: {
      flex: 1,
      minHeight: 0,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },

    showcaseWide: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 24,
      paddingVertical: 12,
      paddingHorizontal: 12,
    },

    mainImageContainer: {
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'visible',
      flexShrink: 0,
    },

    mainImageMobile: {
      width: '100%',
      flex: 1,
      minHeight: 0,
      flexShrink: 1,
    },

    mainImage: {
      width: '100%',
      height: '100%',
    },

    imageHint: {
      position: 'absolute',
      bottom: 10,
      backgroundColor: 'rgba(0,0,0,0.45)',
      borderRadius: 20,
      paddingHorizontal: 13,
      paddingVertical: 6,
    },

    imageHintText: {
      color: '#FFFFFF',
      fontSize: 10,
    },

    // ===================================================
    // TÍTULO MOBILE
    // ===================================================

    mobileTitleContainer: {
      width: '100%',
      height: 46,
      paddingHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },

    mobileProductTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: theme.colors.text,
      textAlign: 'center',
    },

    // ===================================================
    // INFORMAÇÕES WIDE SCREEN
    // ===================================================

    // productInfo: {
    //   flex: 1,
    //   minWidth: 0,
    //   minHeight: 0,
    //   alignSelf: 'stretch',
    // },

    productInfoContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingVertical: 8,
      paddingHorizontal: 12,
    },

    // productCategory: {
    //   fontSize: 12,
    //   fontWeight: '700',
    //   color: theme.colors.primary,
    //   textTransform: 'uppercase',
    //   marginBottom: 10,
    //   letterSpacing: 1,
    // },

    // productTitle: {
    //   fontSize: 29,
    //   fontWeight: '800',
    //   color: theme.colors.text,
    //   marginBottom: 12,
    // },

    // productPrice: {
    //   fontSize: 20,
    //   fontWeight: '700',
    //   color: theme.colors.primary,
    //   marginBottom: 14,
    // },

    // productDescription: {
    //   fontSize: 14,
    //   lineHeight: 23,
    //   color: theme.colors.textSecondary,
    //   marginBottom: 22,
    // },

    // actionButton: {
    //   backgroundColor: theme.colors.primary,
    //   borderRadius: 12,
    //   paddingVertical: 16,
    //   paddingHorizontal: 22,
    //   alignItems: 'center',
    //   justifyContent: 'center',
    // },

    // actionButtonText: {
    //   color: '#FFFFFF',
    //   fontSize: 13,
    //   fontWeight: '800',
    //   letterSpacing: 0.5,
    // },

    // productCounter: {
    //   color: theme.colors.textSecondary,
    //   fontSize: 11,
    //   marginTop: 14,
    // },

    
// ===================================================
// INFORMAÇÕES WIDE SCREEN
// ===================================================

productInfo: {
  flex: 1,
  minWidth: 0,
  minHeight: 0,
  alignSelf: 'stretch',

  // Estrutura vertical fixa
  flexDirection: 'column',
  justifyContent: 'flex-start',
},

// CABEÇALHO FIXO
productHeader: {
  flexShrink: 0,
  paddingHorizontal: 12,
  paddingTop: 8,
},

productCategory: {
  fontSize: 12,
  fontWeight: '700',
  color: theme.colors.primary,
  textTransform: 'uppercase',
  marginBottom: 10,
  letterSpacing: 1,
},

productTitle: {
  fontSize: 29,
  fontWeight: '800',
  color: theme.colors.text,
  marginBottom: 12,
},

// ÁREA FLEXÍVEL
productDetails: {
  flex: 1,
  minHeight: 0,
  paddingHorizontal: 12,
},

// RESERVA UM ESPAÇO FIXO PARA O PREÇO
productPriceContainer: {
  height: 48,
  flexShrink: 0,
  justifyContent: 'center',
},

productPrice: {
  fontSize: 20,
  fontWeight: '700',
  color: theme.colors.primary,
},

// DESCRIÇÃO OCUPA O ESPAÇO DISPONÍVEL
productDescriptionScroll: {
  flex: 1,
  minHeight: 0,
},

productDescriptionContent: {
  flexGrow: 1,
  paddingBottom: 8,
},

productDescription: {
  fontSize: 14,
  lineHeight: 23,
  color: theme.colors.textSecondary,
},

// RODAPÉ FIXO
productFooter: {
  flexShrink: 0,
  paddingHorizontal: 12,
  paddingTop: 12,
  paddingBottom: 8,
},

actionButton: {
  backgroundColor: theme.colors.primary,
  borderRadius: 12,
  paddingVertical: 16,
  paddingHorizontal: 22,
  alignItems: 'center',
  justifyContent: 'center',
},

actionButtonText: {
  color: '#FFFFFF',
  fontSize: 13,
  fontWeight: '800',
  letterSpacing: 0.5,
},

productCounter: {
  color: theme.colors.textSecondary,
  fontSize: 11,
  marginTop: 14,
  textAlign: 'left',
},


    // ===================================================
    // GALERIA INFERIOR
    // ===================================================

    galleryContainer: {
      flexShrink: 0,
      width: '100%',
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      paddingTop: 8,
    },

    galleryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      height: 25,
      paddingHorizontal: 3,
      flexShrink: 0,
    },

    galleryTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.text,
    },

    galleryCount: {
      fontSize: 10,
      color: theme.colors.textSecondary,
    },

    galleryRow: {
      flex: 1,
      minHeight: 0,
      width: '100%',
    },

    thumbnailList: {
      alignItems: 'center',
      paddingHorizontal: GALLERY_PADDING,
      paddingVertical: 2,
    },

    thumbnail: {
      backgroundColor: 'transparent',
      borderRadius: 10,
      padding: 3,
      borderWidth: 2,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'flex-start',
      flexShrink: 0,
    },

    thumbnailSelected: {
      borderColor: theme.colors.primary,
    },

    thumbnailImageContainer: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },

    thumbnailImage: {
      width: '100%',
      height: '100%',
    },

    thumbnailTitle: {
      color: theme.colors.textSecondary,
      fontSize: 9,
      fontWeight: '600',
      textAlign: 'center',
      marginTop: 3,
      width: '100%',
    },

    thumbnailTitleSelected: {
      color: theme.colors.primary,
      fontWeight: '800',
    },

    // ===================================================
    // MODAL
    // ===================================================

    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'flex-end',
    },

    bottomSheet: {
      backgroundColor: theme.colors.card,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: 24,
      paddingBottom: 35,
      maxHeight: '88%',
    },

    handle: {
      alignSelf: 'center',
      width: 52,
      height: 5,
      borderRadius: 5,
      backgroundColor: theme.colors.border,
      marginBottom: 22,
      flexShrink: 0,
    },

    modalScrollContent: {
      paddingBottom: 5,
    },

    modalImage: {
      width: '100%',
      height: 190,
      marginBottom: 18,
    },

    modalCategory: {
      color: theme.colors.primary,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      marginBottom: 8,
    },

    modalTitle: {
      fontSize: 23,
      fontWeight: '800',
      color: theme.colors.text,
      marginBottom: 10,
    },

    modalPrice: {
      color: theme.colors.primary,
      fontSize: 19,
      fontWeight: '700',
      marginBottom: 14,
    },

    modalDescription: {
      color: theme.colors.textSecondary,
      fontSize: 15,
      lineHeight: 24,
      marginBottom: 22,
    },

    // ===================================================
    // ESTADO VAZIO
    // ===================================================

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },

    emptyText: {
      color: theme.colors.textSecondary,
      fontSize: 15,
      textAlign: 'center',
      paddingHorizontal: 24,
    },

  });