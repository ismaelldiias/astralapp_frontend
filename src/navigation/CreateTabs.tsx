import React from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import CreateScreen from '../screens/CreateYTVideoScreen';
import CreateInternalArticle from '../screens/CreateInternalArticle';
import CreateCatalog from '../screens/CreateCatalogScreen'
import CreateCatalogItem from '../screens/CreateCatalogItem'
import { useUser } from '../contexts/UserContext';

const TopTab = createMaterialTopTabNavigator();

export default function CreateTabs() {

  const { user } = useUser();
  const role = user?.role;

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
      <TopTab.Screen name="Article" component={CreateInternalArticle} options={{tabBarLabel: "Artigo",}}/>
      <TopTab.Screen name="YouTube" component={CreateScreen} options={{tabBarLabel: "YouTube Vídeo",}}/>
      {role === 'admin' && (
        <TopTab.Screen name="Produto" component={CreateCatalogItem} options={{ tabBarLabel: 'Produto' }}/>
      )}
    </TopTab.Navigator>
  );
}
