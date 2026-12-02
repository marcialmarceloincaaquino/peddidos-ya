import { Redirect } from 'expo-router';

/**
 * La app de producción es exclusiva para clientes: ya no existe la selección
 * de rol ni el acceso rápido con usuarios demo.
 */
export default function RoleSelectScreen() {
  return <Redirect href="/login" />;
}
