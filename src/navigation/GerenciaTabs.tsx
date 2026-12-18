import React from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import GerenciaUserScreen from '../screens/GerenciaUserScreen';
import GerenciaPostScreen from '../screens/GerenciaPostScreen';
import GerenciaCatalogoScreen from '../screens/GerenciaCatalogScreen';
import GerenciaGroupScreen from '../screens/GerenciaGroupScreen';
import GerenciaCursosScreen from "../screens/GerenciaCursosScreen";

const TopTab = createMaterialTopTabNavigator();

export default function HomeTabs() {

  return (

    <TopTab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: 'transparent',
          elevation: 0,
          borderBottomWidth: 0,
        },
        tabBarIndicatorStyle: { backgroundColor: '#6200ee' },
        tabBarLabelStyle: { fontSize: 14, color: '#000' },
      }}
    >
      
      <TopTab.Screen name="Users" component={GerenciaUserScreen} options={{tabBarLabel: "Usuários",}}/>
      <TopTab.Screen name="Posts" component={GerenciaPostScreen} options={{tabBarLabel: "Posts",}}/>
      <TopTab.Screen name="Catalog" component={GerenciaCatalogoScreen} options={{tabBarLabel: "Catálogo",}}/>
      <TopTab.Screen name="Groups" component={GerenciaGroupScreen} options={{tabBarLabel: "Grupos",}}/>
      <TopTab.Screen name="Courses" component={GerenciaCursosScreen} options={{tabBarLabel: "Cursos",}}/>

    </TopTab.Navigator>

  );

}
