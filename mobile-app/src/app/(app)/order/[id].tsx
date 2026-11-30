import {
  CANCELLATION_REASONS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  canRoleCancel,
  findLallaguaZone,
  formatMoney,
  isFinalStatus,
  type OrderStatus,
} from '@pedidos-ya/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';

import { OrderMap, type MapPoint } from '@/components/maps/OrderMap';
import { PaymentSummary } from '@/components/orders/PaymentSummary';
import { StatusTimeline } from '@/components/orders/StatusTimeline';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useOrderTracking } from '@/hooks/useOrderTracking';
import { attachPaymentProof, cancelOrder } from '@/services/orders';
import { pickPaymentProof, uploadPaymentProof } from '@/services/storage';
import { useAuthStore } from '@/stores/authStore';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Array.isArray(id) ? id[0] : id;
  const { order, driverCoords, loading, error, refresh } = useOrderTracking(orderId);

  const profile = useAuthStore((state) => state.profile);
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isCustomer = Boolean(profile && order && profile.id === order.customer_id);
  const canCancel = Boolean(
    profile && order && isCustomer && canRoleCancel(profile.role, order.status),
  );

  const onCancel = async () => {
    if (!order) return;
    if (!reason.trim()) {
      setActionError('Escribí el motivo de la cancelación.');
      return;
    }

    setCancelling(true);
    setActionError(null);
    try {
      await cancelOrder(order.id, reason.trim());
      setShowCancel(false);
      setReason('');
      await refresh();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo cancelar el pedido.');
    } finally {
      setCancelling(false);
    }
  };

  const onUploadProof = async () => {
    if (!order || !profile) return;

    setUploading(true);
    setActionError(null);
    try {
      const localUri = await pickPaymentProof();
      if (!localUri) return;
      const path = await uploadPaymentProof(profile.id, order.id, localUri);
      await attachPaymentProof(order.id, path);
      await refresh();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'No se pudo subir el comprobante.',
      );
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#ea580c" />
        </View>
      </Screen>
    );
  }

  if (!order) {
    return (
      <Screen>
        <View className="px-5 pt-6">
          <Button title="Volver" variant="ghost" onPress={() => router.back()} className="self-start px-0" />
          <EmptyState title="Pedido no encontrado" description={error ?? undefined} />
        </View>
      </Screen>
    );
  }

  const points: MapPoint[] = [];
  if (order.merchant) {
    points.push({
      latitude: order.merchant.latitude,
      longitude: order.merchant.longitude,
      title: order.merchant.name,
      color: '#2563eb',
    });
  }
  points.push({
    latitude: order.delivery_latitude,
    longitude: order.delivery_longitude,
    title: 'Entrega',
    color: '#16a34a',
  });
  if (driverCoords) {
    points.push({
      latitude: driverCoords.latitude,
      longitude: driverCoords.longitude,
      title: 'Repartidor',
      color: '#ea580c',
    });
  }

  const canUploadProof =
    isCustomer &&
    order.payment_method === 'qr' &&
    !isFinalStatus(order.status) &&
    !order.payment_proof_url;

  return (
    <Screen scroll>
      <View className="px-5 pt-4">
        <Pressable onPress={() => router.back()} className="mb-3">
          <Text className="text-sm font-medium text-brand-600">← Volver</Text>
        </Pressable>

        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-2xl font-bold text-neutral-900">#{order.code}</Text>
            <Text className="mt-1 text-sm text-neutral-500">
              {new Date(order.created_at).toLocaleString('es-BO')}
            </Text>
          </View>
          <Badge
            label={ORDER_STATUS_LABELS[order.status]}
            tone={ORDER_STATUS_TONE[order.status]}
          />
        </View>

        <Card className="mt-5">
          <StatusTimeline status={order.status} />
          {order.cancellation_reason ? (
            <Text className="mt-2 text-sm text-red-600">
              Motivo: {order.cancellation_reason}
            </Text>
          ) : null}
        </Card>

        <Card className="mt-4">
          <Text className="mb-2 text-base font-semibold text-neutral-900">
            {order.merchant?.name ?? 'Comercio'}
          </Text>
          {(order.order_items ?? []).map((line) => (
            <View key={line.id} className="flex-row justify-between py-1">
              <Text className="flex-1 pr-3 text-sm text-neutral-700">
                {line.quantity}× {line.product_name}
              </Text>
              <Text className="text-sm text-neutral-800">{formatMoney(line.line_total)}</Text>
            </View>
          ))}
          <View className="mt-3 border-t border-neutral-200 pt-3">
            <PaymentSummary
              subtotal={order.subtotal}
              deliveryFee={order.delivery_fee}
              total={order.total}
              paymentMethod={order.payment_method}
              cashReceived={order.cash_received}
              changeAmount={order.change_amount}
            />
          </View>
        </Card>

        <Card className="mt-4">
          <Text className="text-base font-semibold text-neutral-900">Entrega</Text>
          {order.delivery_zone ? (
            <Text className="mt-2 text-xs font-semibold uppercase tracking-wide text-brand-700">
              {findLallaguaZone(order.delivery_zone)?.label ?? order.delivery_zone}
            </Text>
          ) : null}
          <Text className="mt-2 text-sm text-neutral-700">{order.delivery_address_line}</Text>
          {order.delivery_reference ? (
            <Text className="mt-1 text-sm text-neutral-500">Referencia: {order.delivery_reference}</Text>
          ) : null}
          {order.notes ? (
            <Text className="mt-2 text-sm text-neutral-500">Nota: {order.notes}</Text>
          ) : null}
          {order.driver?.full_name ? (
            <Text className="mt-3 text-sm text-neutral-700">
              Repartidor: {order.driver.full_name}
              {order.driver.phone ? ` · ${order.driver.phone}` : ''}
            </Text>
          ) : null}
        </Card>

        <View className="mt-4">
          <OrderMap points={points} height={240} />
        </View>

        {order.payment_method === 'qr' ? (
          <Card className="mt-4">
            <Text className="text-base font-semibold text-neutral-900">Pago por QR</Text>
            <Text className="mt-1 text-sm text-neutral-500">
              {order.payment_proof_url
                ? 'Comprobante cargado. El comercio lo va a verificar.'
                : 'Escaneá el QR del comercio y subí tu comprobante de transferencia.'}
            </Text>
            {order.merchant?.qr_image_url ? (
              <View className="mt-3 items-center rounded-2xl border border-neutral-200 bg-neutral-50 p-3">
                <Image
                  source={{ uri: order.merchant.qr_image_url }}
                  style={{ width: 180, height: 180 }}
                  resizeMode="contain"
                  accessibilityLabel="QR bancario del comercio"
                />
                <Text className="mt-2 text-center text-xs text-neutral-500">
                  Yape / Tigo Money / QR Simple Bolivia
                </Text>
              </View>
            ) : null}
            {canUploadProof ? (
              <Button
                title="Subir comprobante"
                variant="secondary"
                onPress={onUploadProof}
                loading={uploading}
                className="mt-3"
              />
            ) : null}
          </Card>
        ) : null}

        {canCancel ? (
          <View className="mt-4">
            {showCancel ? (
              <Card>
                <Text className="text-base font-semibold text-neutral-900">Cancelar pedido</Text>
                <View className="mt-3 flex-row flex-wrap gap-2">
                  {CANCELLATION_REASONS.slice(0, 4).map((option) => (
                    <Pressable
                      key={option}
                      onPress={() => setReason(option)}
                      className={`rounded-full border px-3 py-1.5 ${
                        reason === option
                          ? 'border-brand-500 bg-brand-50'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <Text className="text-xs text-neutral-700">{option}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextField
                  containerClassName="mt-3"
                  label="Motivo"
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Contanos qué pasó"
                />
                <View className="flex-row gap-3">
                  <Button
                    title="Volver"
                    variant="secondary"
                    onPress={() => setShowCancel(false)}
                    className="flex-1"
                  />
                  <Button
                    title="Cancelar pedido"
                    variant="danger"
                    onPress={onCancel}
                    loading={cancelling}
                    className="flex-1"
                  />
                </View>
              </Card>
            ) : (
              <Button
                title="Cancelar pedido"
                variant="secondary"
                onPress={() => setShowCancel(true)}
              />
            )}
          </View>
        ) : null}

        {actionError ? <Text className="mt-3 text-sm text-red-600">{actionError}</Text> : null}

        {!isFinalStatus(order.status) ? (
          <Text className="mt-4 text-center text-xs text-neutral-400">
            Estado actual: {ORDER_STATUS_LABELS[order.status as OrderStatus]}
          </Text>
        ) : null}

        <View className="h-8" />
      </View>
    </Screen>
  );
}
