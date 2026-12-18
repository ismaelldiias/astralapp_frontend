import React from 'react';
import { TouchableOpacity, Text, Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BottomTabs from './BottomTabs';
import Categories from '../screens/Categories';
import { DrawerActions } from '@react-navigation/native';
import PreviewPostScreen from "../screens/PreviewPostScreen";
import UserProfileScreen from '../screens/UserProfileScreen2';
import CreateInternalArticle from '../screens/CreateInternalArticle';
import CreateYTVideoScreen from '../screens/CreateYTVideoScreen';
import ChartSVG3 from '../../assets/icon3.svg';
import { CategoriesProvider } from '../contexts/CategoryContext';
import GroupDetailsScreen from '../screens/GroupDetailsScreen';
import CreateCatalogItem from '../screens/CreateCatalogItem';
import NotificationScreen from '../screens/NotificationScreen';
import CursosDetailsScreen from '../screens/CursosDetailsScreen';
import GerenciaCursosDetailsScreen from '../screens/GerenciaCursosDetailsScreen';
import { useTheme } from '../contexts/ThemeContext';
import {
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';


import Svg, { Circle, Path, Line } from 'react-native-svg';



const Stack = createNativeStackNavigator();

const menuButtonStyle = {
  marginLeft: Platform.OS === 'web' ? 15 : 0,
  padding: 4,
  justifyContent: 'center' as const,
  alignItems: 'center' as const,
};


type StackNavigatorProps = {
  popupVisible: boolean;
  setPopupVisible: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function StackNavigator({ popupVisible, setPopupVisible }: StackNavigatorProps) {

  const { theme, isDark, setThemeMode } = useTheme();

  const ChartIcon = (
  <Svg
    width={30}
    height={30}
    viewBox="0 0 447 447"
  >
    <Circle cx="223.5" cy="223.5" r="212" fill="none" stroke={theme.colors.text} strokeWidth="22" />

    {[
      "M 233.771,39.787 A 184,184 0 0 1 306.461,59.264",
      "M 324.252,69.535 A 184,184 0 0 1 377.465,122.748",
      "M 387.736,140.539 A 184,184 0 0 1 407.213,213.229",
      "M 407.213,233.771 A 184,184 0 0 1 387.736,306.461",
      "M 377.465,324.252 A 184,184 0 0 1 324.252,377.465",
      "M 306.461,387.736 A 184,184 0 0 1 233.771,407.213",
      "M 213.229,407.213 A 184,184 0 0 1 140.539,387.736",
      "M 122.748,377.465 A 184,184 0 0 1 69.535,324.252",
      "M 59.264,306.461 A 184,184 0 0 1 39.787,233.771",
      "M 39.787,213.229 A 184,184 0 0 1 59.264,140.539",
      "M 69.535,122.748 A 184,184 0 0 1 122.748,69.535",
      "M 140.539,59.264 A 184,184 0 0 1 213.229,39.787",
    ].map((d, i) => (
      <Path key={i} d={d} fill="none" stroke={theme.colors.text} strokeWidth="22" />
    ))}

    {[
      [223.5,156.5,223.5,83.5,28],
      [257,165.476,293.5,102.256,20],
      [281.524,190,344.744,153.5,20],
      [290.5,223.5,363.5,223.5,28],
      [281.524,257,344.744,293.5,20],
      [257,281.524,293.5,344.744,20],
      [223.5,290.5,223.5,363.5,28],
      [190,281.524,153.5,344.744,20],
      [165.476,257,102.256,293.5,20],
      [156.5,223.5,83.5,223.5,28],
      [165.476,190,102.256,153.5,20],
      [190,165.476,153.5,102.256,20],
    ].map(([x1,y1,x2,y2,width], i) => (
      <Line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={theme.colors.text}
        strokeWidth={width}
      />
    ))}

    <Circle cx="223.5" cy="223.5" r="68" fill={theme.colors.text} />
    <Circle cx="223.5" cy="223.5" r="49" fill="none" />
  </Svg>
);

  const navigationTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),

    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),

      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.card,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.notification,
    },
  };

  const renderPopupButton = (): React.ReactElement => (
    <TouchableOpacity
      onPress={() => setPopupVisible(true)}
      style={{
        marginRight: 20,
        width: 30,
        height: 30,
        borderRadius: 18,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
     
      {/* <ChartSVG3/> */}
      {ChartIcon}
    </TouchableOpacity>
  );

  return (
    <CategoriesProvider>
      <Stack.Navigator
        screenOptions={{
          headerTitleAlign: 'left',
          headerStyle: {
            backgroundColor: theme.colors.background,
          },
          headerShadowVisible: true, //linha que divide header e toptabs
          headerTintColor: theme.colors.text,
          headerTitleStyle: {
            fontSize: 20,
            fontWeight: '700',
            color: theme.colors.text,
          },
          contentStyle: {
            backgroundColor: theme.colors.background,
          },
        }}
      >
   
        <Stack.Screen
          name="Main"
          component={BottomTabs}
          options={({ navigation }) => ({
            title: "AstralApp",

            headerTitle: () => (
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '700',
                  transform: [{ translateY: -1 }],
                  color: theme.colors.text
                }}
              >
                AstralApp
              </Text>
            ),

            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                style={menuButtonStyle}
                hitSlop={8}
              >
                <MaterialCommunityIcons
                  name="menu"
                  size={28}
                  color={theme.colors.text}
                />
              </TouchableOpacity>
            ),

            headerRight: () => (
              <>
                <TouchableOpacity
                  onPress={() => setThemeMode(isDark ? "light" : "dark")}
                  style={{
                    width: 30,
                    height: 30,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 10
                  }}
                >
                  <MaterialCommunityIcons
                    name={isDark ? "weather-sunny" : "moon-waning-crescent"}
                    size={28}
                    color={theme.colors.text}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => navigation.navigate('NotificationScreen' as never)}
                  style={{
                    marginRight: 10,
                    marginLeft: 0,
                  }}
                  hitSlop={8}
                >
                  <Ionicons
                    name="notifications"
                    size={28}
                    color={theme.colors.text}
                  />
                </TouchableOpacity>

                {renderPopupButton()}
              </>
            ),
          })}
        />


        <Stack.Screen
          name="UserProfile"
          component={UserProfileScreen}
          options={({ route }: any) => ({
            title: route.params?.title || "Dados do Usuário",
            headerBackTitleVisible: false,
          })}
        />

        <Stack.Screen
                name="Categories"
                component={Categories}
                options={{
                  title: 'Categorias',
                }}
        />

        <Stack.Screen
          name="Preview"
          component={PreviewPostScreen}
          options={({ route }: any) => ({
            title: route.params?.title || "Post",
            headerBackTitleVisible: false,
            headerRight: renderPopupButton,
          })}
        />

        <Stack.Screen name="EditArticle" component={CreateInternalArticle} />
        <Stack.Screen name="EditYoutubeVideo" component={CreateYTVideoScreen} />
        <Stack.Screen name="GroupDetails" component={GroupDetailsScreen} />
        <Stack.Screen name="CatalogoDetailsScreen" component={CreateCatalogItem} />
        <Stack.Screen name="CursosDetailsScreen" component={CursosDetailsScreen} options={{title: 'Detalhes do Curso',}} />
        <Stack.Screen name="GerenciaCursosDetailsScreen" component={GerenciaCursosDetailsScreen} options={{title: 'Gerenciar Curso',}} />
        <Stack.Screen name="NotificationScreen" component={NotificationScreen} options={{title: 'Notificações',}} />

      </Stack.Navigator>
    </CategoriesProvider>
  );
}