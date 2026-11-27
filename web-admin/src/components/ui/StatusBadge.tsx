import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  type OrderStatus,
  type OrderStatusTone,
} from "@pedidos-ya/shared";

const TONES: Record<OrderStatusTone, string> = {
  neutral: "bg-neutral-100 text-neutral-700",
  info: "bg-sky-100 text-sky-700",
  warning: "bg-amber-100 text-amber-800",
  success: "bg-emerald-100 text-emerald-700",
  danger: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[ORDER_STATUS_TONE[status]]}`}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
