
import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';

import {
  RichTextEditor,
  ActionKey,
  ActionMap,
} from '@siposdani87/expo-rich-text-editor';

import { MaterialIcons } from '@expo/vector-icons';

type RichTextEditorComponentProps = {
  value: string;
  onChange: (html: string) => void;
  minHeight?: number;
};

/**
 * Normaliza textos que começam sem uma tag HTML.
 *
 * Exemplo:
 * Eu não sei pra onde vou<p>Segundo parágrafo</p>
 *
 * Resultado:
 * <p>Eu não sei pra onde vou</p><p>Segundo parágrafo</p>
 */
// function normalizeEditorHtml(html: string): string {
//   const trimmed = html.trim();

//   if (!trimmed) {
//     return '';
//   }

//   // Se já começa com uma tag de bloco, não altera.
//   if (
//     /^<(p|div|ul|ol|h[1-6]|blockquote|pre)\b/i.test(trimmed)
//   ) {
//     return trimmed;
//   }

//   // Procura a primeira tag HTML.
//   const firstTagIndex = trimmed.search(/<[a-z][^>]*>/i);

//   // Se não existem tags, envolve todo o texto em um parágrafo.
//   if (firstTagIndex === -1) {
//     return `<p>${trimmed}</p>`;
//   }

//   const firstText = trimmed.slice(0, firstTagIndex).trim();
//   const remainingHtml = trimmed.slice(firstTagIndex);

//   // Envolve apenas o texto que está antes da primeira tag.
//   if (firstText) {
//     return `<p>${firstText}</p>${remainingHtml}`;
//   }

//   return remainingHtml;
// }

// export function cleanEditorHtml(html: string): string {
//   if (!html) return '';

//   return html
//     // Remove comentários HTML.
//     .replace(/<!--[\s\S]*?-->/g, '')

//     // Converte títulos em parágrafos.
//     .replace(/<h[1-6]\b[^>]*>/gi, '<p>')
//     .replace(/<\/h[1-6]>/gi, '</p>')

//     // Converte divs em parágrafos.
//     .replace(/<div\b[^>]*>/gi, '<p>')
//     .replace(/<\/div>/gi, '</p>')

//     // Padroniza negrito: b -> strong.
//     .replace(/<b\b[^>]*>/gi, '<strong>')
//     .replace(/<\/b>/gi, '</strong>')

//     // Padroniza itálico: i -> em.
//     .replace(/<i\b[^>]*>/gi, '<em>')
//     .replace(/<\/i>/gi, '</em>')

//     // Remove tags indesejadas, preservando as permitidas.
//     .replace(
//       /<(?!\/?(?:p|br|strong|em|u)\b)[^>]+>/gi,
//       ''
//     )

//     // Remove atributos das tags permitidas.
//     .replace(/<(p|strong|em|u)\b[^>]*>/gi, '<$1>')
//     .replace(/<br\b[^>]*>/gi, '<br>')

//     // Remove parágrafos vazios.
//     .replace(/<p>\s*<\/p>/gi, '')

//     .trim();
// }

function normalizeEditorHtml(html: string): string {
  const trimmed = html.trim();

  if (!trimmed) {
    return '';
  }

  // Se já começa com uma tag de bloco, não altera.
  if (
    /^<(p|div|ul|ol|h[1-6]|blockquote|pre)\b/i.test(trimmed)
  ) {
    return trimmed;
  }

  const firstTagIndex = trimmed.search(/<[a-z][^>]*>/i);

  if (firstTagIndex === -1) {
    return `<p>${trimmed}</p>`;
  }

  const firstText = trimmed.slice(0, firstTagIndex).trim();
  const remainingHtml = trimmed.slice(firstTagIndex);

  if (firstText) {
    return `<p>${firstText}</p>${remainingHtml}`;
  }

  return remainingHtml;
}

export function cleanEditorHtml(html: string): string {
  if (!html) return '';

  return html
    // Remove comentários HTML.
    .replace(/<!--[\s\S]*?-->/g, '')

    // Converte títulos em parágrafos.
    .replace(/<h[1-6]\b[^>]*>/gi, '<p>')
    .replace(/<\/h[1-6]>/gi, '</p>')

    // Converte divs em parágrafos.
    .replace(/<div\b[^>]*>/gi, '<p>')
    .replace(/<\/div>/gi, '</p>')

    // Padroniza negrito.
    .replace(/<b\b[^>]*>/gi, '<strong>')
    .replace(/<\/b>/gi, '</strong>')

    // Padroniza itálico.
    .replace(/<i\b[^>]*>/gi, '<em>')
    .replace(/<\/i>/gi, '</em>')

    // Preserva listas ordenadas e não ordenadas.
    .replace(/<ul\b[^>]*>/gi, '<ul>')
    .replace(/<ol\b[^>]*>/gi, '<ol>')
    .replace(/<li\b[^>]*>/gi, '<li>')

    // Remove tags indesejadas, preservando as permitidas.
    .replace(
      /<(?!\/?(?:p|br|strong|em|u|ul|ol|li)\b)[^>]+>/gi,
      ''
    )

    // Remove atributos das tags permitidas.
    .replace(/<(p|strong|em|u|ul|ol|li)\b[^>]*>/gi, '<$1>')
    .replace(/<br\b[^>]*>/gi, '<br>')

    // Remove parágrafos vazios.
    .replace(/<p>\s*<\/p>/gi, '')

    .trim();
}

export default function RichTextEditorComponent({
  value,
  onChange,
  minHeight = 320,
}: RichTextEditorComponentProps) {
  // Normaliza o valor recebido.
  const normalizedValue = useMemo(
    () => cleanEditorHtml(
      normalizeEditorHtml(value)
    ),
    [value]
  );

  const actionMap: ActionMap = {
    [ActionKey.undo]: ({ selected }) => (
      <MaterialIcons
        name="undo"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.redo]: ({ selected }) => (
      <MaterialIcons
        name="redo"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.bold]: ({ selected }) => (
      <MaterialIcons
        name="format-bold"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.italic]: ({ selected }) => (
      <MaterialIcons
        name="format-italic"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.underline]: ({ selected }) => (
      <MaterialIcons
        name="format-underlined"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.unorderedList]: ({ selected }) => (
      <MaterialIcons
        name="format-list-bulleted"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.orderedList]: ({ selected }) => (
      <MaterialIcons
        name="format-list-numbered"
        size={22}
        color={selected ? '#7048C6' : '#40394A'}
      />
    ),

    [ActionKey.clear]: () => null,
    [ActionKey.code]: () => null,
  };

  return (
    <View style={styles.editorCard}>
      <RichTextEditor
        value={normalizedValue}
        onValueChange={onChange}
        actionMap={actionMap}
        minHeight={minHeight}
        selectionColor="#C9B5F4"
        textStyle={styles.editorText}
        containerStyle={[
          styles.editorContainer,
          { minHeight },
        ]}
        toolbarStyle={styles.libraryToolbar}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  editorCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E0EF',
    borderRadius: 12,
    padding: 12,
    overflow: 'hidden',
  },

  libraryToolbar: {
    borderBottomWidth: 1,
    borderBottomColor: '#EAE5F1',
    paddingBottom: 2,
  },

  editorContainer: {
    borderWidth: 0,
    padding: 4,
  },

  editorText: {
    fontSize: 16,
    color: '#332D3D',
    lineHeight: 25,
    textAlign: 'justify',
  },
});
