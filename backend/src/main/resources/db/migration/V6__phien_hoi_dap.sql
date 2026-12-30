CREATE TABLE phien_hoi_dap (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  trang_thai varchar(20) NOT NULL DEFAULT 'OPEN'
    CHECK (trang_thai IN ('OPEN', 'HANDOFF_REQUESTED', 'CLOSED')),
  noi_dung jsonb,
  version int NOT NULL DEFAULT 0 CHECK (version >= 0),
  tu_van_id uuid UNIQUE REFERENCES tu_van(id),
  CHECK ((trang_thai = 'HANDOFF_REQUESTED') = (tu_van_id IS NOT NULL))
);
