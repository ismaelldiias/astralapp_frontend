// src/hooks/useLayoutMode.ts
import { useWindowDimensions } from 'react-native';

const WIDE_BREAKPOINT = 900;

export function useLayoutMode() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT && width > height;
  return { isWide, width, height };
}