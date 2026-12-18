import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

import CursosScreen from '../screens/CursosScreen';
import WikiHomeScreen from '../screens/WikiHomeScreen';
import { useTheme } from '../contexts/ThemeContext';


const TopTab = createMaterialTopTabNavigator();

export default function WikiTabs() {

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
      <TopTab.Screen
        name="explorer"
        component={WikiHomeScreen}
        options={{
          tabBarLabel: 'Explorar',
        }}
      />

      <TopTab.Screen
        name="curses"
        component={CursosScreen}
        options={{
          tabBarLabel: 'Cursos',
        }}
      />
    </TopTab.Navigator>
  );
}