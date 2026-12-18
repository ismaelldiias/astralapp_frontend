import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from "react-native";

import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from "@react-navigation/drawer";

import StackNavigator from "./StackNavigator";
import { Aries } from "../../assets/constelations";

import CustomDrawerContent from "../screens/CustomDrawerContent";

const Drawer = createDrawerNavigator();

interface Props {
  popupVisible: boolean;
  setPopupVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function DrawerNavigator({
  popupVisible,
  setPopupVisible,
}: Props) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <CustomDrawerContent {...props} />
      )}
      screenOptions={{
  headerShown: false,

  drawerStyle: {
    backgroundColor: "#020617",
    width: 300,
  },

  overlayColor: "rgba(0,0,0,0.7)",
}}
    >
      <Drawer.Screen name="Main">
        {(props) => (
          <StackNavigator
            {...props}
            popupVisible={popupVisible}
            setPopupVisible={setPopupVisible}
          />
        )}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}