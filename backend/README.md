# Backend (Spring Boot 3, Java 21)

Hiện có: khởi động, Flyway chạy V1 đến V5, và `GET /api/v1/health`. Chưa có nghiệp vụ.

- Package gốc `com.team.health`, chia module theo [docs/thiet-ke.md](../docs/thiet-ke.md): `identity`, `catalog`, `prescription`, `order`, `reminder`, `sharing`, `notification`, `admin`, `shared`.
- Migration ở [`src/main/resources/db/migration/`](src/main/resources/db/migration/). Không sửa V1 đến V5; thay đổi mới bắt đầu từ V6.
- Service kiểm tra luật trước và trả 409 bằng tiếng Việt. Trigger trong CSDL là lớp chặn cuối, có test ở `LuatDonThuocTest`.

```bash
./mvnw test          # cần Docker đang chạy
```

Chạy ngoài Docker: mở cổng CSDL bằng `docker-compose.dev.yml`, đặt biến `DB_PASSWORD` rồi chạy `./mvnw spring-boot:run`.
