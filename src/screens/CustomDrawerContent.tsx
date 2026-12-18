import { View, Text, StyleSheet, TouchableOpacity, Dimensions, } from "react-native";
import { DrawerContentScrollView, } from "@react-navigation/drawer";
import { Aries } from "../../assets/constelations";
import { useAppLogout } from "../services/authService";
import { getSignByIndex } from "../constants/astrology";
import { useUser } from "../contexts/UserContext";
import { useChart } from "../contexts/ChartContext";
import { SIGNS,CONSTELLATION_SVGS, PLANETS_MAP, HOUSES_MAP } from "../constants/astrology";
import { useFonts } from 'expo-font';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";

const { width, height } = Dimensions.get("window");

const stars = Array.from({ length: 200 }).map(() => ({
  left: Math.random() * width,
  top: Math.random() * height, //ocupa toda a altura da tela
  size: Math.random() * 3 + 1,
}));

function ProfileDrawerHeader() {

  const { mapaNatal } = useChart();
  const { user } = useUser();
  const [fontsLoaded] = useFonts({HamburgSymbols: require('../../assets/fonts/HamburgSymbols.ttf'),});

  if (!fontsLoaded) {
    return null;
  }

  const signNum = mapaNatal?.sun.sign_num ?? 0;
  const signKey = SIGNS[signNum]?.key ?? "aries"; // fallback para Áries
  const SignSVG = CONSTELLATION_SVGS[signKey];

  return (
    <>
        {stars.map((star, index) => (
          <View
            key={index}
            style={[
              styles.star,
              {
                left: star.left,
                top: star.top,
                width: star.size,
                height: star.size,
                borderRadius: star.size / 2,
              },
            ]}
          />
        ))}
        <View style={styles.profileSection}>
        <View style={styles.avatarCircle}>
            <SignSVG
            height="80%"
            width="80%"
            color="#fff"
            />
        </View>

        <Text style={styles.name}>
            {user?.nickname}
        </Text>

        {/* peguei foi signo e nn o planeta, melhorar aqui */}
        <Text style={styles.placement}>
            <Text style={styles.signSymbol}>{PLANETS_MAP["sun"]?.symbol}</Text>
            {" "}Sol em{" "}
            <Text style={styles.sign}>{getSignByIndex(mapaNatal?.sun?.sign_num ?? 0).name}</Text>
        </Text>

        {!mapaNatal?.chart_information.unknownTime &&
        <Text style={styles.placement}>
            <Text style={styles.signSymbol}>{HOUSES_MAP["1"]?.symbol}</Text>
            {" "}Ascendente em{" "}
            <Text style={styles.sign}>{getSignByIndex(mapaNatal?.first_house?.sign_num ?? 0).name}</Text>
        </Text>}

        <Text style={styles.placement}>
            <Text style={styles.signSymbol}>{PLANETS_MAP["moon"]?.symbol}</Text>
            {" "}Lua em{" "}
            <Text style={styles.sign}>{getSignByIndex(mapaNatal?.moon?.sign_num ?? 0).name}</Text>
        </Text>
        </View>

          {mapaNatal?.chart_information.unknownTime &&
        <Text style={styles.placement}>
            {" "}
        </Text>}

    </>
  );
}

export default function CustomDrawerContent(props: any) {

  const navigation = useNavigation<any>();
  const logout = useAppLogout();

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.container} >

      <ProfileDrawerHeader />

      <View style={styles.divider} />

       <View style={styles.menu}>
        <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate("UserProfile")}>
            <MaterialIcons name="person" size={24} color="#fff" style={styles.menuIcon} />
            <Text style={styles.menuText}>Perfil</Text>
        </TouchableOpacity>

        {/* <TouchableOpacity style={styles.menuButton} onPress={() => console.log("Configurações")}>
            <MaterialIcons name="settings" size={24} color="#fff" style={styles.menuIcon} />
            <Text style={styles.menuText}>Configurações</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuButton} onPress={() => console.log("Ajuda")}>
            <MaterialIcons name="help-outline" size={24} color="#fff" style={styles.menuIcon} />
            <Text style={styles.menuText}>Ajuda</Text>
        </TouchableOpacity> */}

        <TouchableOpacity style={styles.menuButton} onPress={logout}>
            <MaterialIcons name="logout" size={24} color="#fff" style={styles.menuIcon} />
            <Text style={styles.menuText}>Sair</Text>
        </TouchableOpacity>
       </View>


    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#020617",
  },

  star: {
  position: "absolute",
  backgroundColor: "white",
  opacity: 0.5,
},
  hero: {
    paddingTop: 70,
    paddingBottom: 50,
    alignItems: "center",
  },

  welcome: {
    color: "#CBD5E1",
    fontSize: 18,
  },

  appName: {
    color: "#FFF",
    fontSize: 34,
    fontWeight: "800",
    marginTop: 4,
  },

  item: {
  color: "#FFFFFF",
  fontSize: 18,
  fontWeight: "500",
  paddingVertical: 18,
},

  profileSection: {
  alignItems: "center",
  paddingTop: 70,
  paddingBottom: 10,
},

avatarCircle: {
  width: 120,
  height: 120,
  borderRadius: 60,

  borderWidth: 2,
  borderColor: "#6C5CE7",

  justifyContent: "center",
  alignItems: "center",

  backgroundColor: "#020617",

  shadowColor: "#6C5CE7",
  shadowOpacity: 0.8,
  shadowRadius: 18,
  shadowOffset: {
    width: 0,
    height: 0,
  },

  elevation: 12,
},

name: {
  color: "#FFFFFF",
  fontSize: 22,
  fontWeight: "700",
  marginVertical: 18,
},

placement: {
  color: "#FFFFFF",
  fontSize: 14,
  marginTop: 6,
},

sign: {
  color: "#8B7BFF",
  fontWeight: "700",

  textShadowColor: "#6C5CE7",
  textShadowRadius: 6,
},
divider: {
  height: 2,

  backgroundColor: "#6C5CE7",

  marginHorizontal: 40,

  marginVertical: 20,

  shadowColor: "#6C5CE7",
  shadowOpacity: 1,
  shadowRadius: 10,

  elevation: 8,
},
signSymbol: {
  fontFamily: "HamburgSymbols",
  fontSize: 16,
  lineHeight: 18,
  includeFontPadding: false, // Android
  },



  menu: {
    marginTop: 20,
    paddingHorizontal: 20,
  },

  menuButton: {
    padding: 12,
    marginBottom: 20,

    backgroundColor: "#020617",
    borderWidth: 2,
    borderColor: "#6C5CE7",
    borderRadius: 8,

    shadowColor: "#6C5CE7",
    shadowOpacity: 0.8,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,

    flexDirection: "row",
    alignItems: "flex-start", justifyContent: "flex-start",
  },

  menuIcon: {
    marginRight: 10, // espaço entre ícone e texto
  },

  menuText: {
    color: "#fff",
    fontSize: 16,
  },
});

