import { useMemo, useSyncExternalStore } from "react";

const STEP = 30_000;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, STEP);
  return () => clearInterval(timer);
}

/** Giờ hiện tại, cập nhật mỗi 30 giây. Trả về null khi dựng ở máy chủ để HTML không lệch với trình duyệt. */
export function useNow(): Date | null {
  const tick = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / STEP),
    () => null,
  );
  return useMemo(() => (tick === null ? null : new Date(tick * STEP)), [tick]);
}
