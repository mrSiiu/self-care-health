# Dữ liệu demo nhà thuốc trực tuyến

[`pharmacy-system.json`](pharmacy-system.json) chứa dữ liệu giả cho 36 bảng trong [thiết kế CSDL đề xuất](../../docs/pharmacy-database-design.md). Mỗi khóa UUID được dùng nhất quán giữa các bảng. Trường `scenarios` liệt kê mã tham chiếu để tìm các bản ghi liên quan. Dữ liệu chụp tại 15:00 ngày 28/12/2026 theo giờ Việt Nam.

| Kịch bản | Dữ liệu minh họa |
| --- | --- |
| `MIXED_CART` | Một khách có giỏ tự phục vụ, hồ sơ ETC chờ duyệt và một lượt ETC đã giữ tại quầy. |
| `OTC_FEFO_DELIVERY` | Mua hai vỉ bằng 20 viên, xuất 7 viên từ lô đầu và 13 viên từ lô tiếp theo, giao thành công và thu COD 18.000 đồng. |
| `ETC_REVOKED` | Thu hồi duyệt, hủy lượt giữ và giải phóng 10 viên vào tồn khả dụng. |
| `ETC_REJECTED` | Hồ sơ bị từ chối, chưa phát sinh lượt giữ hoặc phân bổ tồn. |

`table_counts` cho biết số dòng từng bảng. `tables` chứa các bản ghi theo tên bảng. Các trường `object_key` là tham chiếu mẫu trong fixture. Khi cần nhập dữ liệu vào PostgreSQL, dùng DDL tương ứng với ERD đề xuất và xử lý khóa vòng giữa `rx_case` và `rx_revision` trong một giao dịch.
