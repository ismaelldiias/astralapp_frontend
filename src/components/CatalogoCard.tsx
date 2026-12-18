import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

interface Props {
  largura: number;

  preco?: string;
  imagem: string;

  botaoTexto: string;

  onBotao: () => void;
  onOpen: () => void;
}

export default function CatalogoCard({
  largura,
  preco,
  imagem,
  botaoTexto,
  onBotao,
  onOpen,
}: Props){

  const PRICE_SIZE = Math.max(12, Math.min(largura * 0.06, 20));       // era 14 / 0.08 / 28

  const BUTTON_TEXT_SIZE = Math.max(11, Math.min(largura * 0.045, 15)); // era 12 / 0.055 / 18


  return (
    <View
    style={[
        styles.container,
        {
            width: largura,
        },
    ]}
>
      <TouchableOpacity activeOpacity={0.9} onPress={onOpen}>
        <Image
          source={{ uri: imagem }}
          resizeMode="cover"
          style={[
    styles.image,
    {
        width: largura,
        height: largura,
    },
]}
        />
      </TouchableOpacity>

      <View style={styles.content}>
  {!!preco && (
    <Text
  style={[
    styles.price,
    {
      fontSize: PRICE_SIZE,
    },
  ]}
>
  {preco}
</Text>
  )}
</View>

        <TouchableOpacity
 style={styles.button}

          onPress={onBotao}
        >
          <Text
  style={[
    styles.buttonText,
    {
      fontSize: BUTTON_TEXT_SIZE,
    },
  ]}
>
  {botaoTexto}
</Text>
        </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
  width: '100%',
},

  image:{
    borderRadius:20,
},

  content: {
    paddingHorizontal: 18,
    paddingTop: 8,        // era 18
    minHeight: 40,        // era 70
    justifyContent: 'center',
    alignItems: 'center',
  },

  price: {
    fontWeight: '700',
    marginBottom: 8,      // era 16
    textAlign: 'center',
  },

  button: {
    alignSelf: 'stretch',
    backgroundColor: '#6E46AE',
    paddingVertical: 8,   // era 12
    marginBottom: 6,      // era 10
    borderRadius: 12,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFF',
    fontWeight: '700',
  },
});