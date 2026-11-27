import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_DESCRIPTIONS,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  parseMoneyInput,
  validateCashPayment,
  type OrderQuote,
  type PaymentMethod,
} from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { PaymentSummary } from '@/components/orders/PaymentSummary';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useLocation } from '@/hooks/useLocation';
import { reverseGeocode } from '@/services/locations';
import { createOrder, quoteOrder } from '@/services/orders';
import { useAuthStore } from '@/stores/authStore';
import { cartSubtotal, useCartStore } from '@/stores/cartStore';

export default function CartScreen() {
  const profile = useAuthStore((state) => state.profile);
  const merchant = useCartStore((state) => state.merchant);
  const items = useCartStore((state) => state.items);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const { coords, error: locationError } = useLocation();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [cashInput, setCashInput] = useState('');
  const [address, setAddress] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = cartSubtotal(items);
  const cashReceived = parseMoneyInput(cashInput);
  const cashValidation =
    paymentMethod === 'efectivo'
      ? validateCashPayment(quote?.total ?? subtotal, cashReceived)
      : null;

  useEffect(() => {
    if (!merchant || items.length === 0 || !coords) return undefined;

    let active = true;
    setQuoteLoading(true);

    quoteOrder(
      merchant.id,
      items.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
      coords,
    )
      .then((data) => {
        if (!active) return;
        setQuote(data);
        setQuoteError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setQuote(null);
        setQuoteError(
          cause instanceof Error ? cause.message : 'No se pudo cotizar el pedido.',
        );
      })
      .finally(() => {
        if (active) setQuoteLoading(false);
      });

    return () => {
      active = false;
    };
  }, [merchant, items, coords]);

  const autoFilled = useRef(false);
  useEffect(() => {
    if (!coords || autoFilled.current) return;
    autoFilled.current = true;
    reverseGeocode(coords)
      .then((value) => {
        if (value) setAddress(value);
      })
      .catch(() => {});
  }, [coords]);

  const onPlaceOrder = async () => {
    if (!profile || !merchant) return;

    if (!coords) {
      setError('Necesitamos tu ubicación para calcular el envío.');
      return;
    }

    if (!address.trim()) {
      setError('Ingresá la dirección de entrega.');
      return;
    }

    if (paymentMethod === 'efectivo' && !cashValidation?.ok) {
      setError(cashValidation?.error ?? 'Indicá con cuánto efectivo vas a pagar.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const orderId = await createOrder({
        merchantId: merchant.id,
        items: items.map((line) => ({
          product_id: line.product.id,
          quantity: line.quantity,
        })),
        paymentMethod,
        cashReceived: paymentMethod === 'efectivo' ? cashReceived : null,
        addressLine: address.trim(),
        addressReference: reference.trim() || null,
        latitude: coords.latitude,
        longitude: coords.longitude,
        notes: notes.trim() || null,
      });

      clear();
      router.replace({ pathname: '/order/[id]', params: { id: orderId } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo crear el pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0 || !merchant) {
    return (
      <Screen>
        <View className="px-5 pt-6">
          <Text className="text-2xl font-bold text-neutral-900">Carrito</Text>
          <EmptyState
            title="Tu carrito está vacío"
            description="Agregá productos de un comercio para empezar."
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
        <Text className="text-2xl font-bold text-neutral-900">Carrito</Text>
        <Text className="mt-1 text-sm text-neutral-500">{merchant.name}</Text>

        <View className="mt-5">
          {items.map((line) => (
            <View
              key={line.product.id}
              className="mb-3 rounded-2xl border border-neutral-200 bg-white p-4"
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-base font-semibold text-neutral-900">
                    {line.product.name}
                  </Text>
                  <Text className="mt-1 text-sm text-neutral-500">
                    {formatMoney(line.product.price)} c/u
                  </Text>
                </View>
                <Text className="text-base font-semibold text-neutral-900">
                  {formatMoney(line.product.price * line.quantity)}
                </Text>
              </View>

              <View className="mt-3 flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <Pressable
                    onPress={() => decrement(line.product.id)}
                    className="h-8 w-8 items-center justify-center rounded-full bg-neutral-100"
                  >
                    <Text className="text-lg font-semibold text-neutral-700">−</Text>
                  </Pressable>
                  <Text className="min-w-6 text-center text-base font-semibold">
                    {line.quantity}
                  </Text>
                  <Pressable
                    onPress={() => increment(line.product.id)}
                    className="h-8 w-8 items-center justify-center rounded-full bg-brand-100"
                  >
                    <Text className="text-lg font-semibold text-brand-700">+</Text>
                  </Pressable>
                </View>
                <Pressable onPress={() => remove(line.product.id)}>
                  <Text className="text-sm text-red-600">Quitar</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        <View className="mt-2 rounded-2xl border border-neutral-200 bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-neutral-900">Resumen</Text>
            {quoteLoading ? <ActivityIndicator size="small" color="#ea580c" /> : null}
          </View>
          <View className="mt-3">
            <PaymentSummary
              subtotal={quote?.subtotal ?? subtotal}
              deliveryFee={quote?.delivery_fee ?? 0}
              total={quote?.total ?? subtotal}
              paymentMethod={paymentMethod}
              cashReceived={paymentMethod === 'efectivo' ? cashReceived : null}
              changeAmount={cashValidation?.change ?? null}
            />
          </View>
          {quoteError ? <Text className="mt-3 text-sm text-red-600">{quoteError}</Text> : null}
          {quote && quote.min_order_total > 0 && quote.subtotal < quote.min_order_total ? (
            <Text className="mt-3 text-sm text-amber-700">
              El pedido mínimo para tu zona es {formatMoney(quote.min_order_total)}.
            </Text>
          ) : null}
        </View>

        <Text className="mb-2 mt-6 text-base font-semibold text-neutral-900">Forma de pago</Text>
        {PAYMENT_METHODS.map((method) => (
          <Pressable
            key={method}
            onPress={() => setPaymentMethod(method)}
            className={`mb-2 rounded-xl border p-4 ${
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

        {paymentMethod === 'efectivo' ? (
          <View className="mt-3">
            <TextField
              label="¿Con cuánto vas a pagar?"
              value={cashInput}
              onChangeText={setCashInput}
              keyboardType="numeric"
              placeholder="Ej: 150000"
              error={
                cashInput.length > 0 && cashValidation && !cashValidation.ok
                  ? cashValidation.error
                  : null
              }
              hint={
                cashValidation?.ok
                  ? `Tu cambio será ${formatMoney(cashValidation.change)}`
                  : 'El repartidor llevará el cambio.'
              }
            />
          </View>
        ) : null}

        <Text className="mb-2 mt-4 text-base font-semibold text-neutral-900">Entrega</Text>
        <TextField
          label="Dirección"
          value={address}
          onChangeText={setAddress}
          placeholder="Calle, número, barrio"
        />
        <TextField
          label="Referencia"
          value={reference}
          onChangeText={setReference}
          placeholder="Portón, timbre, piso..."
        />
        <TextField
          label="Notas para el comercio"
          value={notes}
          onChangeText={setNotes}
          placeholder="Opcional"
        />

        {locationError ? (
          <Text className="mb-3 text-sm text-amber-700">{locationError}</Text>
        ) : null}
        {error ? <Text className="mb-3 text-sm text-red-600">{error}</Text> : null}

        <Button
          title={`Confirmar pedido · ${formatMoney(quote?.total ?? subtotal)}`}
          onPress={onPlaceOrder}
          loading={submitting}
          disabled={Boolean(quoteError) || !coords}
        />
        <View className="h-8" />
      </View>
    </Screen>
  );
}
