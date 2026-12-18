import { View, useWindowDimensions } from 'react-native';
import Popup from './Popup';
import ChartWithInfo from './ChartWithInfo';
import { AstroMap } from '../contexts/ChartContext';

export default function ChartPopup({ visible, onClose, mapa, mapaSecundario }: {
  visible: boolean;
  onClose: () => void;
  mapa: AstroMap;
  mapaSecundario?: AstroMap;
}) {
  const { width, height } = useWindowDimensions();

  return (
    <Popup visible={visible} onClose={onClose}>
      {/* caixa com a tela inteira (menos uma folga pro padding do popup) */}
      <View style={{ width: width * 0.95, height: height * 0.85 }}>
        <ChartWithInfo
          mapaPrincipal={mapa}
          mapaSecundario={mapaSecundario}
          fitHeight
          showInfo={false}
          maxSize={2000}   // sem o teto de 700 do uso normal
        />
      </View>
    </Popup>
  );
}