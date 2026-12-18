import Toast from 'react-native-toast-message';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ShowToastParams {
  type: ToastType;
  text1: string;
  text2?: string;
}

const showToast = ({
  type,
  text1,
  text2,
}: ShowToastParams) => {
  Toast.show({
    type,
    text1,
    text2,
    position: 'top',
    visibilityTime: 3000,
  });
};

export const showSuccessToast = (
  text1: string,
  text2?: string
) => {
  showToast({
    type: 'success',
    text1,
    text2,
  });
};

export const showErrorToast = (
  text1: string,
  text2?: string
) => {
  showToast({
    type: 'error',
    text1,
    text2,
  });
};

export const showInfoToast = (
  text1: string,
  text2?: string
) => {
  showToast({
    type: 'info',
    text1,
    text2,
  });
};


export const showWarningToast = (
  text1: string,
  text2?: string
) => {
  showToast({
    type: 'warning',
    text1,
    text2,
  });
};