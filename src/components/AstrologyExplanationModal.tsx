
import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface AstrologyExplanationSection {
  title: string;
  content: string;
}

export interface AstrologyExplanationData {
  title: string;
  subtitle?: string;
  sections: AstrologyExplanationSection[];
}

interface AstrologyExplanationModalProps {
  visible: boolean;
  data: AstrologyExplanationData | null;
  onClose: () => void;
}

export default function AstrologyExplanationModal({
  visible,
  data,
  onClose,
}: AstrologyExplanationModalProps) {
  const { height } = useWindowDimensions();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        {/* Fundo clicável para fechar */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Fechar explicação"
        />

        <View
          style={[
            styles.modal,
            { maxHeight: height * 0.85 },
          ]}
        >
          {/* Cabeçalho fixo */}
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>
                {data?.title ?? 'Explicação'}
              </Text>

              {!!data?.subtitle && (
                <Text style={styles.subtitle}>
                  {data.subtitle}
                </Text>
              )}
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              style={styles.closeButton}
            >
              <Ionicons
                name="close"
                size={24}
                color="#333"
              />
            </Pressable>
          </View>

          <View style={styles.divider} />

          {/* Conteúdo com rolagem */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator
          >
            {data?.sections.map((section, index) => (
              <View
                key={`${section.title}-${index}`}
                style={styles.section}
              >
                <Text style={styles.sectionTitle}>
                  {section.title}
                </Text>

                <Text style={styles.sectionContent}>
                  {section.content}
                </Text>
              </View>
            ))}
          </ScrollView>

          {/* Rodapé fixo */}
          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              style={styles.button}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>Fechar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#252238',
  },
  subtitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 6,
  },
  closeButton: {
    padding: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E5E3EA',
  },
  scroll: {
    flexShrink: 1,
  },
  content: {
    padding: 20,
    gap: 22,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#59418C',
  },
  sectionContent: {
    fontSize: 15,
    lineHeight: 23,
    color: '#444',
  },
  footer: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E3EA',
  },
  button: {
    backgroundColor: '#59418C',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
});
