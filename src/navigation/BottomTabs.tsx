import React, { ComponentProps } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeTabs from './HomeTabs';
import CreateTabs from './CreateTabs';
// import CreateStack from './CreateStack';
import WikiTabs from './WikiTabs';
import CatalogoTabs from './CatalogoTabs';
import GerenciaTabs from './GerenciaTabs';
import StatisticsTabs from './StatisticsTabs';
import { useUser } from '../contexts/UserContext';
import { useTheme } from '../contexts/ThemeContext';
import { MaterialIcons } from '@expo/vector-icons';

const BottomTab = createBottomTabNavigator();

export default function BottomTabs() {

  const { user } = useUser();
  const { theme } = useTheme();
  const role = user?.role;

  return (
    <BottomTab.Navigator 
      screenOptions={({ route }) => ({
        headerShown: false, 
        
        tabBarIcon: ({ color, size }) => {
          let iconName: ComponentProps<typeof MaterialIcons>['name'] = 'help-outline'; 

          if (route.name === 'Home') {
            iconName = 'home';
          } else if (route.name === 'Catálogo') {
            iconName = 'storefront';
          } else if (route.name === 'Wiki') {
            iconName = 'menu-book';
          } else if (route.name === 'Create') {
            iconName = 'add-circle-outline';
          } else if (route.name === 'Statistics') {
            iconName = 'bar-chart';
          } else if (route.name === 'Gerencia') {
            iconName = 'settings';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        }, // 👈 A vírgula que estava faltando aqui!

        // Cores das abas
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inactive,

        // Background da barra
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
        },

        // Cor dos textos
        tabBarLabelStyle: {
          fontWeight: '600',
        },
      })}
    >
      <BottomTab.Screen name="Home" component={HomeTabs} />
      <BottomTab.Screen name="Catálogo" component={CatalogoTabs} />
      <BottomTab.Screen name="Wiki" component={WikiTabs} />

      {(role === "astrologer" || role === "admin") && (
        <>
          <BottomTab.Screen name="Create" component={CreateTabs} />
          <BottomTab.Screen name="Statistics" component={StatisticsTabs} />
        </>
      )}

      {role === "admin" && (
          <BottomTab.Screen name="Gerencia" component={GerenciaTabs} />
      )}
    </BottomTab.Navigator>
  );
}