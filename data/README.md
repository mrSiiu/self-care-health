# Dữ liệu

## 1. Danh mục thuốc cấp phép lưu hành – Cục Quản lý Dược (Bộ Y tế)

Thư mục `data/dav/` chứa quy trình nạp dữ liệu công khai chính thức từ **Cổng Dịch vụ công Cục Quản lý Dược – Bộ Y tế**:
- Cổng tra cứu: <https://dichvucong.dav.gov.vn/congbothuoc/index>
- Endpoint công khai: `POST https://dichvucong.dav.gov.vn/api/services/app/soDangKy/GetAllPublicServerPaging`

| Tệp | Nội dung |
| --- | --- |
| `data/dav/fetch_dav.py` | Lấy danh mục thuốc còn hiệu lực (không hết hạn, không bị rút SĐK) và sinh JSON + SQL idempotent |
| `data/dav/dav-catalog.json` | Bản snapshot JSON đã lọc từ DAV (`soDangKy`, `tenThuoc`, `hoatChatChinh`, `hamLuong`, `dangBaoChe`, `dongGoi`, `soQuyetDinh`, `congTySanXuat`) |
| `data/dav/import-dav.sql` | Script SQL nạp `hoat_chat`, `thuoc`, `thuoc_hoat_chat` vào PostgreSQL (chạy lại nhiều lần không trùng) |
| `data/dav/seed-dev-branches.sql` | Seed cục bộ 3 chi nhánh (`nha_thuoc`) và tồn kho theo lô còn hạn (`ton_kho`) để kiểm thử đặt thuốc |

> **Phân biệt rõ dữ liệu thật và dữ liệu dev**:
> - **Dữ liệu thật từ DAV**: tên thuốc, số đăng ký, hoạt chất, hàm lượng, dạng bào chế, quy cách đóng gói.
> - **Dữ liệu tham chiếu cục bộ**: DAV không công bố giá bán lẻ, chi nhánh hay tồn kho; giá trong `import-dav.sql` chỉ gán khi `gia IS NULL` để kiểm thử. Phân loại `ke_don` được gán bảo thủ (mặc định `true` cho thuốc kê đơn/chưa chắc chắn).

### Nạp vào PostgreSQL (Docker Compose)

```bash
docker compose --env-file .env -f infra/compose.yml exec -T postgres psql -v ON_ERROR_STOP=1 -U tram_thuoc -d tram_thuoc < data/dav/import-dav.sql
docker compose --env-file .env -f infra/compose.yml exec -T postgres psql -v ON_ERROR_STOP=1 -U tram_thuoc -d tram_thuoc < data/dav/seed-dev-branches.sql
```

### Cập nhật lại snapshot hoặc sinh lại SQL

```bash
python data/dav/fetch_dav.py
# Hoặc sinh lại SQL offline từ JSON có sẵn:
python data/dav/fetch_dav.py --from-json data/dav/dav-catalog.json
```

---

## 2. Bộ DDXPlus (mã lịch sử ngoài hệ thống hiện hành)

Bộ **DDXPlus** không được đưa vào git vì dung lượng lớn.

1. Tải từ Figshare (bản 20043374): <https://figshare.com/articles/dataset/DDXPlus_Dataset/20043374>
2. Giải nén vào `data/raw/`: `release_train_patients`, `release_validate_patients`, `release_test_patients`, `release_conditions.json`, `release_evidences.json`.

Trích dẫn: Fansi Tchango et al., *DDXPlus: A New Dataset For Automatic Medical Diagnosis*, NeurIPS 2022.
