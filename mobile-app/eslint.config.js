// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
    rules: {
      // Las pantallas cargan datos al montar; el patrón setState dentro de useEffect
      // es intencional en esta app (fetch inicial + polling/Realtime).
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
