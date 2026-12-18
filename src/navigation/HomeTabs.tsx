import React from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import TodayScreen from '../screens/TodayScreen';
import MyScreen from '../screens/MyScreen';
import { useTheme } from '../contexts/ThemeContext';

const TopTab = createMaterialTopTabNavigator();

export default function HomeTabs() {

  const { theme } = useTheme();

  return (
    <TopTab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          elevation: 0,
          borderBottomWidth: 0,
        },
        // Indicador da aba selecionada
        tabBarIndicatorStyle: {
          backgroundColor: theme.colors.primary,
        },

        // Texto das abas
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.text,

        tabBarLabelStyle: {
          fontSize: 14,
          fontWeight: '600',
          textTransform: 'none',
        },
        // Fundo da área das telas
        sceneStyle: {
          backgroundColor: theme.colors.background,
        },
      }}
    >
      <TopTab.Screen name="Hoje & Previsões" component={TodayScreen} />
      <TopTab.Screen name="Meu Mapa" component={MyScreen} />
      {/* <TopTab.Screen name="Home" component={Home} /> */}
    </TopTab.Navigator>
  );
}
