import { useWindowDimensions } from 'react-native';

const BASE_WIDTH = 375;

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const fontSize = (size: number) => {
    const scale = width / BASE_WIDTH;

    return Math.min(size * scale, size * 1.25);
  };

  return {
    fontSize,
    width,
    height,
  };
}