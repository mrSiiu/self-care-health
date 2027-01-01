/** Chữ hiển thị cho các mã trạng thái máy chủ trả về. Mã lạ thì báo chung, không hiện mã thô. */
const LABELS = {
  order: {
    MOI: "Mới",
    DANG_CHUAN_BI: "Đang chuẩn bị",
    SAN_SANG: "Sẵn sàng",
    DANG_GIAO: "Đang giao",
    HOAN_TAT: "Hoàn tất",
    DA_HUY: "Đã hủy",
  },
  payment: { TAI_QUAY: "Tại quầy", ONLINE: "Trực tuyến" },
  consultation: { CHO: "Đang chờ dược sĩ", DANG_TU_VAN: "Đang tư vấn", DA_DONG: "Đã đóng" },
  share: { CHO: "Chờ bác sĩ chấp nhận", DA_NHAN: "Bác sĩ đã chấp nhận", DA_RUT: "Đã rút đồng ý" },
  proposal: { AVAILABLE: "Chờ khách xác nhận", ACCEPTED: "Đã xác nhận", UNAVAILABLE: "Không còn hiệu lực" },
} satisfies Record<string, Record<string, string>>;

export function statusLabel(kind: keyof typeof LABELS, code: string): string {
  return (LABELS[kind] as Record<string, string>)[code] ?? "Chưa rõ trạng thái";
}
