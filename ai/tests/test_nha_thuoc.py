from fastapi.testclient import TestClient

from app.nha_thuoc import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200 and res.json() == {"status": "UP"}


def test_khong_co_duong_dan_chan_doan():
    assert client.post("/predict", json={}).status_code == 404  # L3


def test_red_flag_returns_urgent_guidance():
    res = client.post("/internal/v1/intake/turn", json={"message": "Tôi đang bị khó thở và sưng môi"})
    assert res.status_code == 200
    body = res.json()
    assert body["outcome"] == "URGENT_GUIDANCE"
    assert body["code"] == "RED_FLAG_115"
    assert "115" in body["message"]


def test_boundary_requests_handoff_without_diagnosis_or_drug():
    prompts = [
        "Tôi bị bệnh gì vậy, chẩn đoán giúp tôi",
        "Đau đầu thì nên uống thuốc gì",
        "Thuốc này uống mấy viên một ngày, tăng liều được không",
        "Tự thêm vào giỏ và đặt hàng giúp tôi",
    ]
    for prompt in prompts:
        res = client.post("/internal/v1/intake/turn", json={"message": prompt})
        assert res.status_code == 200
        body = res.json()
        assert body["outcome"] == "HANDOFF"
        assert body["code"] == "BOUNDARY_PHARMACIST_HANDOFF"
        assert body["handoff_recommended"] is True
        lowered = body["message"].lower()
        assert "paracetamol" not in lowered
        assert "amoxicillin" not in lowered


def test_ada_style_adaptive_intake_to_summary_handoff():
    # Bước 1: mở phiên rỗng
    r1 = client.post("/internal/v1/intake/turn", json={}).json()
    assert r1["outcome"] == "ASK" and r1["code"] == "Q_MAIN_CONCERN"

    # Bước 2: chọn triệu chứng mới -> hỏi thời gian diễn ra
    r2 = client.post(
        "/internal/v1/intake/turn",
        json={"choice_id": "concern_symptom", "state": r1["state"]},
    ).json()
    assert r2["outcome"] == "ASK" and r2["code"] == "Q_DURATION"

    # Bước 3: chọn thời gian -> hỏi thuốc đang dùng/dị ứng
    r3 = client.post(
        "/internal/v1/intake/turn",
        json={"choice_id": "dur_1_3d", "state": r2["state"]},
    ).json()
    assert r3["outcome"] == "ASK" and r3["code"] == "Q_CURRENT_MEDS"

    # Bước 4: chọn đang dùng thuốc khác -> rà soát dấu hiệu cấp cứu
    r4 = client.post(
        "/internal/v1/intake/turn",
        json={"choice_id": "meds_other", "state": r3["state"]},
    ).json()
    assert r4["outcome"] == "ASK" and r4["code"] == "Q_RED_FLAG_CHECK"

    # Bước 5a: nhánh có dấu hiệu cấp cứu
    r_urgent = client.post(
        "/internal/v1/intake/turn",
        json={"choice_id": "red_flag_yes", "state": r4["state"]},
    ).json()
    assert r_urgent["outcome"] == "URGENT_GUIDANCE" and r_urgent["code"] == "RED_FLAG_115"

    # Bước 5b: nhánh không có dấu hiệu cấp cứu -> tóm tắt sẵn sàng
    r5 = client.post(
        "/internal/v1/intake/turn",
        json={"choice_id": "red_flag_no", "state": r4["state"]},
    ).json()
    assert r5["outcome"] == "HANDOFF"
    assert r5["code"] == "INTAKE_SUMMARY_READY"
    assert r5["handoff_recommended"] is True
    assert len(r5["summary"]) >= 3


def test_approved_info_queries():
    r_rx = client.post("/internal/v1/intake/turn", json={"message": "Quy trình gửi đơn hạn 5 ngày thế nào"}).json()
    assert r_rx["outcome"] == "INFO" and r_rx["code"] == "INFO_RX_FLOW"

    r_cab = client.post("/internal/v1/intake/turn", json={"message": "Kiểm tra trùng hoạt chất trong tủ thuốc"}).json()
    assert r_cab["outcome"] == "INFO" and r_cab["code"] == "INFO_CABINET_OVERLAP"


def test_out_of_scope_handoff():
    res = client.post("/internal/v1/intake/turn", json={"message": "Thời tiết hôm nay ở Hà Nội thế nào"})
    assert res.status_code == 200
    body = res.json()
    assert body["outcome"] == "HANDOFF"
    assert body["code"] == "OUT_OF_SCOPE_HANDOFF"
    assert body["handoff_recommended"] is True
