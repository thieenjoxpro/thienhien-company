// CRM: thông tin khách đầy đủ, nợ đầu kỳ, ghi chú kèm ngày hẹn, sổ kho theo phát sinh, mức tồn tối thiểu, hoá đơn.
// Tồn kho từ đây là tổng các phát sinh trong stock_moves; bảng stock (số cứng) chuyển thành phát sinh "dau-ky" rồi bỏ.
export const CRM = `
ALTER TABLE customers ADD COLUMN company text;
ALTER TABLE customers ADD COLUMN tax_code text;
ALTER TABLE customers ADD COLUMN area text;
ALTER TABLE customers ADD COLUMN email text;
ALTER TABLE customers ADD COLUMN note text;
ALTER TABLE customers ADD COLUMN opening_debt bigint NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN opening_at timestamptz;
ALTER TABLE customers ADD CONSTRAINT customers_opening CHECK (opening_debt = 0 OR opening_at IS NOT NULL);
CREATE TABLE customer_notes (
  id serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  body text NOT NULL,
  remind_on date,
  done_at timestamptz,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_notes_customer ON customer_notes (customer_id, created_at);
CREATE INDEX customer_notes_remind ON customer_notes (remind_on) WHERE done_at IS NULL;
CREATE TABLE stock_moves (
  id serial PRIMARY KEY,
  sku text NOT NULL,
  quantity numeric(14, 3) NOT NULL,
  kind text NOT NULL CHECK (kind IN ('dau-ky', 'xuong-lam', 'mua-ve', 'ban', 'huy-don', 'dem-kho')),
  order_id integer REFERENCES orders(id),
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_moves_sku ON stock_moves (sku, created_at);
INSERT INTO stock_moves (sku, quantity, kind, note) SELECT sku, quantity, 'dau-ky', 'Chuyển từ số tồn cũ' FROM stock WHERE quantity <> 0;
DROP TABLE stock;
CREATE TABLE stock_minimums (
  sku text PRIMARY KEY,
  quantity numeric(14, 3) NOT NULL CHECK (quantity > 0)
);
ALTER TABLE payments ADD COLUMN created_by text;
ALTER TABLE orders ADD COLUMN cancelled_by text;
ALTER TABLE orders ADD COLUMN invoice_wanted boolean NOT NULL DEFAULT false;
CREATE TABLE invoices (
  id serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES orders(id),
  number text NOT NULL,
  issued_on date NOT NULL,
  amount bigint NOT NULL,
  file text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz,
  removed_by text
);
CREATE UNIQUE INDEX invoices_order ON invoices (order_id) WHERE removed_at IS NULL
`;
