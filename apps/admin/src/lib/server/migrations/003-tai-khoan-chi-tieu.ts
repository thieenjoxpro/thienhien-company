// Tắt được tài khoản, nhật ký thao tác, sổ chi tiêu.
export const TAI_KHOAN_CHI_TIEU = `
ALTER TABLE admin_users ADD COLUMN disabled_at timestamptz;
CREATE TABLE audit_log (
  id serial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  username text NOT NULL,
  action text NOT NULL,
  target text,
  detail text
);
CREATE INDEX audit_log_at ON audit_log (at DESC, id DESC);
CREATE TABLE expenses (
  id serial PRIMARY KEY,
  spent_on date NOT NULL,
  category text NOT NULL CHECK (category IN ('vat-tu', 'dien-nuoc', 'van-chuyen', 'sua-may', 'khac')),
  amount bigint NOT NULL CHECK (amount > 0),
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  cancelled_by text
);
CREATE INDEX expenses_spent_on ON expenses (spent_on)
`;
