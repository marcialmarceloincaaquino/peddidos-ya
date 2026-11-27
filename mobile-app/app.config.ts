import type { ConfigContext, ExpoConfig } from 'expo/config';

const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Pedidos Ya',
  slug: 'pedidos-ya',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'pedidosya',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.pedidosya.local',
    config: {
      googleMapsApiKey,
    },
  },
  android: {
    package: 'com.pedidosya.local',
    adaptiveIcon: {
      backgroundColor: '#fff7ed',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    config: {
      googleMaps: {
        apiKey: googleMapsApiKey,
      },
    },
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#fff7ed',
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Pedidos Ya usa tu ubicación para mostrar comercios cercanos y seguir el pedido en vivo.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Permite seleccionar el comprobante de pago desde tu galería.',
        cameraPermission: 'Permite tomar una foto del comprobante de pago.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
});
