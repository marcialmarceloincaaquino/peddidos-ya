import {
  LALLAGUA_ZONES,
  PAYMENT_METHODS,
  PAYMENT_METHOD_DESCRIPTIONS,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  parseMoneyInput,
  roundMoney,
  validateCashPayment,
  type Coordinates,
  type LallaguaZoneId,
  type PaymentMethod,
} from '@pedidos-ya/shared';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import { LocationPicker } from '@/components/maps/LocationPicker';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { createOrder } from '@/services/api/orders';
import { loadDeliveryPreference, saveDeliveryPreference } from '@/services/deliveryPreferences';
import { useAuthStore } from '@/stores/authStore';
import { cartItemCount, cartSubtotal, useCartStore } from '@/stores/cartStore';

export default function CartScreen() {
  const profile = useAuthStore((state) => state.profile);
  const merchant = useCartStore((state) => state.merchant);
  const items = useCartStore((state) => state.items);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const remove = useCartStore((state) => state.remove);
  const clearCart = useCartStore((state) => state.clear);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [cashInput, setCashInput] = useState('');
  const [address, setAddress] = useState('');
  const [reference, setReference] = useState('');
  const [zoneId, setZoneId] = useState<LallaguaZoneId>('centro');
  const [coords, setCoords] = useState<Coordinates>(LALLAGUA_ZONES[0].center);
  const [mapCenter, setMapCenter] = useState<Coordinates>(LALLAGUA_ZONES[0].center);
  const [gpsTracking, setGpsTracking] = useState(false);
  const [gpsLocating, setGpsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locationSubscription = useRef<Location.LocationSubscription | null>(null);
  const watchToken = useRef(0);

  const selectedZone = LALLAGUA_ZONES.find((zone) => zone.id === zoneId) ?? LALLAGUA_ZONES[0];

  /** Al entrar al carrito pedimos permiso y centramos el pin en el GPS real. */
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const preference = await loadDeliveryPreference();
      if (!preference || cancelled) return;

      setAddress(preference.address);
      setReference(preference.reference);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;

        if (status !== 'granted') {
          setGpsError('Permiso de ubicación denegado. Podés arrastrar el pin manualmente.');
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (cancelled) return;

        const next = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCoords(next);
        setMapCenter(next);
      } catch (cause) {
        if (!cancelled) {
          setGpsError(
            cause instanceof Error ? cause.message : 'No pudimos obtener tu ubicación GPS.',
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /** Cortamos el watch al desmontar la pantalla. */
  useEffect(
    () => () => {
      locationSubscription.current?.remove();
      locationSubscription.current = null;
    },
    [],
  );

  const stopGpsTracking = () => {
    watchToken.current += 1;
    locationSubscription.current?.remove();
    locationSubscription.current = null;
    setGpsTracking(false);
  };

  const startGpsTracking = async () => {
    setGpsError(null);
    setGpsLocating(true);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsError('Necesitamos permiso de ubicación para usar tu GPS en tiempo real.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const next = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setCoords(next);
      setMapCenter(next);

      const token = watchToken.current + 1;
      watchToken.current = token;

      const subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5 },
        (update) => {
          const live = {
            latitude: update.coords.latitude,
            longitude: update.coords.longitude,
          };
          setCoords(live);
          setMapCenter(live);
        },
        (reason) => setGpsError(reason),
      );

      // Si el usuario detuvo el seguimiento mientras se creaba la suscripción.
      if (watchToken.current !== token) {
        subscription.remove();
        return;
      }

      locationSubscription.current?.remove();
      locationSubscription.current = subscription;
      setGpsTracking(true);
    } catch (cause) {
      setGpsError(cause instanceof Error ? cause.message : 'No se pudo iniciar el GPS.');
    } finally {
      setGpsLocating(false);
    }
  };

  /** Fijar el pin a mano (zona o mapa) desactiva el seguimiento en vivo. */
  const applyManualCoords = (next: Coordinates) => {
    if (gpsTracking) stopGpsTracking();
    setCoords(next);
    setMapCenter(next);
  };

  const subtotal = cartSubtotal(items);
  const deliveryFee = merchant?.delivery_fee ?? 0;
  const total = roundMoney(subtotal + deliveryFee);
  const count = cartItemCount(items);

  const cashReceived = parseMoneyInput(cashInput);
  const cashValidation = useMemo(
    () => (paymentMethod === 'efectivo' ? validateCashPayment(total, cashReceived) : null),
    [paymentMethod, total, cashReceived],
  );

  const onSubmit = async () => {
    if (!profile || !merchant || items.length === 0) return;

    if (address.trim().length < 5) {
      setError('Ingresá una dirección de entrega válida.');
      return;
    }

    if (paymentMethod === 'efectivo' && !cashValidation?.ok) {
      setError(cashValidation?.error ?? 'Indicá con cuánto efectivo vas a pagar.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await createOrder({
        customer_id: profile.id,
        store_id: merchant.id,
        items: items.map((line) => ({
          product_id: line.product.id,
          quantity: line.quantity,
        })),
        payment_method: paymentMethod,
        cash_tendered: paymentMethod === 'efectivo' ? cashReceived : null,
        delivery_address: address.trim(),
        delivery_zone: zoneId,
        delivery_reference: reference.trim() || null,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });

      // Vaciamos el carrito en cuanto el servidor confirma la creación (200/201).
      clearCart();

      // Recordamos la dirección para autocompletar el próximo pedido.
      await saveDeliveryPreference({
        address: address.trim(),
        reference: reference.trim(),
        zoneId,
      });

      // `refresh` fuerza a la pestaña de pedidos a volver a consultar el API.
      router.replace({
        pathname: '/client-orders',
        params: { refresh: Date.now().toString() },
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'No se pudo crear el pedido.';

      console.error('[cart] Error al confirmar pedido:', cause);
      setError(message);
      Alert.alert('Error al pedir', message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!merchant || items.length === 0) {
    return (
      <Screen>
        <View className="px-5 pt-8">
          <Text className="text-2xl font-bold text-neutral-900">Tu carrito</Text>
          <EmptyState
            title="El carrito está vacío"
            description="Agregá productos desde el menú de un comercio."
            actionTitle="Ver comercios"
            onAction={() => router.push('/client-home')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Tu carrito</Text>
        <Text className="mt-1 text-sm text-neutral-500">
          {merchant.name} · {count} {count === 1 ? 'producto' : 'productos'}
        </Text>

        <Card className="mt-5">
          {items.map((line) => (
            <View key={line.product.id} className="mb-4 last:mb-0">
              <View className="flex-row items-start justify-between">
                <Text className="flex-1 pr-3 text-sm font-medium text-neutral-900">
                  {line.product.name}
                </Text>
                <Text className="text-sm font-semibold text-neutral-800">
                  {formatMoney(line.product.price * line.quantity)}
                </Text>
              </View>
              <View className="mt-2 flex-row items-center">
                <Pressable
                  onPress={() => decrement(line.product.id)}
                  className="h-8 w-8 items-center justify-center rounded-full border border-neutral-300"
                >
                  <Text className="text-lg text-neutral-700">−</Text>
                </Pressable>
                <Text className="mx-4 text-sm font-semibold text-neutral-900">{line.quantity}</Text>
                <Pressable
                  onPress={() => increment(line.product.id)}
                  className="h-8 w-8 items-center justify-center rounded-full border border-neutral-300"
                >
                  <Text className="text-lg text-neutral-700">+</Text>
                </Pressable>
                <Pressable onPress={() => remove(line.product.id)} className="ml-auto">
                  <Text className="text-xs font-medium text-red-600">Quitar</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </Card>

        <Card className="mt-4">
          <View className="flex-row justify-between py-0.5">
            <Text className="text-sm text-neutral-500">Subtotal</Text>
            <Text className="text-sm text-neutral-700">{formatMoney(subtotal)}</Text>
          </View>
          <View className="flex-row justify-between py-0.5">
            <Text className="text-sm text-neutral-500">Envío</Text>
            <Text className="text-sm text-neutral-700">{formatMoney(deliveryFee)}</Text>
          </View>
          <View className="mt-2 flex-row justify-between border-t border-neutral-200 pt-2">
            <Text className="text-base font-semibold text-neutral-900">Total</Text>
            <Text className="text-base font-semibold text-brand-700">{formatMoney(total)}</Text>
          </View>
        </Card>

        <Text className="mb-2 mt-6 text-base font-semibold text-neutral-900">Método de pago</Text>
        <View className="gap-2">
          {PAYMENT_METHODS.map((method) => (
            <Pressable
              key={method}
              onPress={() => setPaymentMethod(method)}
              className={`rounded-2xl border p-4 ${
                paymentMethod === method
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-neutral-200 bg-white'
              }`}
            >
              <Text className="text-sm font-semibold text-neutral-900">
                {PAYMENT_METHOD_LABELS[method]}
              </Text>
              <Text className="mt-1 text-xs text-neutral-500">
                {PAYMENT_METHOD_DESCRIPTIONS[method]}
              </Text>
            </Pressable>
          ))}
        </View>

        {paymentMethod === 'efectivo' ? (
          <View className="mt-4">
            <TextField
              label="¿Con cuánto billete vas a pagar?"
              value={cashInput}
              onChangeText={setCashInput}
              keyboardType="decimal-pad"
              placeholder={String(total)}
              error={cashInput ? cashValidation?.error : null}
            />
            {cashValidation?.ok ? (
              <Text className="-mt-2 mb-3 text-xs text-emerald-700">
                Tu cambio: {formatMoney(cashValidation.change)}
              </Text>
            ) : null}
          </View>
        ) : (
          <Text className="mt-3 text-xs text-neutral-500">
            Vas a transferir por QR. El comprobante se coordina con el repartidor.
          </Text>
        )}

        <View className="mt-6">
          <Text className="mb-2 text-base font-semibold text-neutral-900">Punto de entrega</Text>

          <TextField
            label="Dirección escrita"
            value={address}
            onChangeText={setAddress}
            placeholder="Calle, número, avenida"
          />

          <Text className="mb-2 text-sm font-medium text-neutral-700">
            Zona / barrio de referencia
          </Text>
          <View className="mb-4 flex-row flex-wrap gap-2">
            {LALLAGUA_ZONES.map((zone) => {
              const active = zone.id === zoneId;
              return (
                <Pressable
                  key={zone.id}
                  onPress={() => {
                    setZoneId(zone.id);
                    applyManualCoords(zone.center);
                  }}
                  className={`rounded-full border px-3 py-2 ${
                    active
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-neutral-200 bg-white active:bg-neutral-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      active ? 'text-brand-700' : 'text-neutral-700'
                    }`}
                  >
                    {zone.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextField
            label="Referencia visual de la casa"
            value={reference}
            onChangeText={setReference}
            placeholder="Ej: portón verde, frente a la cancha, segundo piso"
          />
          <Text className="-mt-2 mb-3 text-xs text-neutral-500">
            En Llallagua una buena referencia ayuda a que el repartidor llegue más rápido.
          </Text>

          <Pressable
            disabled={gpsLocating}
            onPress={() => {
              if (gpsTracking) {
                stopGpsTracking();
              } else {
                void startGpsTracking();
              }
            }}
            className={`mb-3 flex-row items-center justify-center rounded-2xl border px-4 py-3 ${
              gpsTracking
                ? 'border-emerald-500 bg-emerald-50'
                : 'border-brand-500 bg-brand-500'
            }`}
          >
            {gpsLocating ? (
              <ActivityIndicator size="small" color={gpsTracking ? '#059669' : '#ffffff'} />
            ) : (
              <Text
                className={`text-center text-sm font-semibold ${
                  gpsTracking ? 'text-emerald-700' : 'text-white'
                }`}
              >
                {gpsTracking
                  ? '⏹ Detener GPS y mover el pin manualmente'
                  : '📍 Usar mi ubicación GPS en tiempo real'}
              </Text>
            )}
          </Pressable>

          {gpsTracking ? (
            <View className="mb-3 flex-row items-center">
              <View className="mr-2 h-2 w-2 rounded-full bg-emerald-500" />
              <Text className="text-xs text-emerald-700">
                GPS activo: el pin y las coordenadas se actualizan al moverte.
              </Text>
            </View>
          ) : null}
          {gpsError ? (
            <Text className="mb-3 text-xs text-amber-700">{gpsError}</Text>
          ) : null}

          <LocationPicker
            value={coords}
            onChange={applyManualCoords}
            center={mapCenter}
            height={240}
          />
          <Text className="mt-2 text-xs text-neutral-500">
            Zona seleccionada: {selectedZone.label} · {coords.latitude.toFixed(5)},{' '}
            {coords.longitude.toFixed(5)}
          </Text>
        </View>

        {error ? <Text className="mb-3 text-sm text-red-600">{error}</Text> : null}

        <Button
          title={`Confirmar pedido · ${formatMoney(total)}`}
          onPress={() => void onSubmit()}
          loading={submitting}
        />
        <View className="h-8" />
      </View>
    </Screen>
  );
}
