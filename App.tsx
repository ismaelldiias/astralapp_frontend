import { AppState } from 'react-native';
import React, { useState, useEffect } from "react";
import { triggerAstroRefresh } from './src/infra/astroRefresh';
import { useAppLogout } from './src/services/authService';
import { AstroProvider } from './src/contexts/ChartContext';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { UserProvider, useUser } from './src/contexts/UserContext';
import { useChart } from './src/contexts/ChartContext';
import Toast from 'react-native-toast-message';
import { CustomToast } from './src/components/CustomToast';
import LoginScreen from './src/screens/LoginScreen';
import CompleteProfileScreen from './src/screens/CompleteProfileScreen';
import DrawerNavigator from './src/navigation/DrawerNavigator'
import ChartPopup from './src/components/Popup2';
import { ThemeProvider } from './src/contexts/ThemeContext';

const toastConfig = {
  success: (props: any) => (
    <CustomToast {...props} type="success" />
  ),

  error: (props: any) => (
    <CustomToast {...props} type="error" />
  ),

  info: (props: any) => (
    <CustomToast {...props} type="info" />
  ),

  warning: (props: any) => (
    <CustomToast {...props} type="warning" />
  ),
};


function AppContent() {
  
  const { authState } = useUser();
  const { mapaNatal } = useChart();

  // Registra o logout global e conecta os contexts.
  useAppLogout();

  const [popupVisible, setPopupVisible] = useState(false);

  useEffect(() => {

    let lastState = AppState.currentState;

    const subscription = AppState.addEventListener('change', (nextState) => {
      const becameActive = lastState.match(/inactive|background/) && nextState === 'active';

      if (becameActive) {
        //Dispara o refresh global do mapa do momento
        triggerAstroRefresh();
      }

      lastState = nextState;
    });

    return () => subscription.remove();
  }, []);

  return (
    <>
      <NavigationContainer>
        {authState === "loggedOut" && <LoginScreen />}
        {authState === "needsProfileCompletion" && <CompleteProfileScreen />}
        {authState === "loggedIn" && <DrawerNavigator
          popupVisible={popupVisible}
          setPopupVisible={setPopupVisible}
      />}
      </NavigationContainer>
      
      {mapaNatal && (
        <ChartPopup
          visible={popupVisible}
          onClose={() => setPopupVisible(false)}
          mapa={mapaNatal}
        />
      )}

      {/* Toast deve ficar aqui, fora de qualquer container */}
      <Toast config={toastConfig} />
    </>
  );
}

export default function App() {

  return (
    <ThemeProvider>
  <AstroProvider>
    <SafeAreaProvider>
      <UserProvider>
        <AppContent />
      </UserProvider>
    </SafeAreaProvider>
  </AstroProvider>
  </ThemeProvider>
  );
}
