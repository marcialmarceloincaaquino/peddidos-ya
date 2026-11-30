"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface OrdersRealtimeProps {
  merchantId: string | null;
}

/**
 * El backend Express no expone Realtime, así que refrescamos el listado con
 * polling cada 10 segundos.
 */
export function OrdersRealtime({ merchantId }: OrdersRealtimeProps) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      router.refresh();
    }, 10_000);

    return () => clearInterval(timer);
  }, [merchantId, router]);

  return null;
}
