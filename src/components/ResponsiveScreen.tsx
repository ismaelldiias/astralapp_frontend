// src/components/ResponsiveScreen.tsx
import React, { ReactNode } from 'react';
import { View, ScrollView, StyleSheet, RefreshControlProps } from 'react-native';
import { useLayoutMode } from '../hooks/useLayoutMode';

type Props = {
  /** Lado esquerdo na tela larga; no celular vem primeiro */
  left: ReactNode;
  /** Lado direito na tela larga (ex.: o gráfico) */
  right?: ReactNode;
  /** Conteúdo que vai abaixo do `right` no celular (ex.: tabela) */
  bottom?: ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** tela larga: o lado do conteúdo (left + bottom) vira ScrollView */
  scrollContent?: boolean;
};

export default function ResponsiveScreen({ left, right, bottom, refreshControl, scrollContent = false }: Props) {
  const { isWide } = useLayoutMode();

  if (isWide) {
    return (
      <View style={styles.wideRoot}>
        <View style={styles.wideSide}>{right}</View>
        {scrollContent ? (
          <ScrollView style={styles.wideSide} refreshControl={refreshControl}>
            {left}
            {bottom}
          </ScrollView>
        ) : (
          <View style={[styles.wideSide, styles.wideLeft]}>
            {left}
            {bottom}
          </View>
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} refreshControl={refreshControl}>
      {left}
      {right}
      {bottom}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10 },
  wideRoot: { flex: 1, flexDirection: 'row' },
  wideSide: { flex: 1, padding: 10 },
  wideLeft: { overflow: 'hidden' },
});