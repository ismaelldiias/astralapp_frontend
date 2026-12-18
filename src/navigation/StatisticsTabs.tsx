import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import StatisticsSearchScreen from '../screens/StatisticsSearchScreen';
import StatisticsUserScreen from '../screens/StatisticsUserScreen';
import StatisticsPostScreen from '../screens/StatisticsPostScreen';

const TopTab = createMaterialTopTabNavigator();

export default function HomeTabs() {
  return (
    <TopTab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: "transparent",
          elevation: 0,
          borderBottomWidth: 0,
        },
        tabBarIndicatorStyle: {
          backgroundColor: "#6E46AE",
        },
        tabBarLabelStyle: {
          fontSize: 14,
          color: "#000",
        },
      }}
    >
      <TopTab.Screen
        name="Users"
        component={StatisticsUserScreen}
        options={{
          tabBarLabel: "Usuários",
        }}
      />

      <TopTab.Screen
        name="Posts"
        component={StatisticsPostScreen}
        options={{
          tabBarLabel: "Posts",
        }}
      />

      <TopTab.Screen
        name="Search"
        component={StatisticsSearchScreen}
        options={{
          tabBarLabel: "Pesquisa",
        }}
      />
    </TopTab.Navigator>
  );
}