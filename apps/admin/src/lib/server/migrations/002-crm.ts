// CRM: thông tin khách đầy đủ, nợ đầu kỳ, ghi chú kèm ngày hẹn, sổ kho theo phát sinh, mức tồn tối thiểu, hoá đơn.
// Tồn kho từ đây là tổng các phát sinh trong stock_moves. Lịch sử cũ dựng lại từ phiếu nhập, đơn, lần huỷ và lần đếm kho;
// phần còn chênh với số tồn đang có (đếm kho thời chưa ghi lại) thành một dòng "dau-ky" đứng đầu, nên tồn không đổi.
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
ALTER TABLE stock_receipts ADD COLUMN source text NOT NULL DEFAULT 'mua-ve' CHECK (source IN ('xuong-lam', 'mua-ve'));
ALTER TABLE stock_receipts ADD COLUMN cancelled_by text;
CREATE TABLE stock_moves (
  id serial PRIMARY KEY,
  sku text NOT NULL,
  quantity numeric(14, 3) NOT NULL,
  kind text NOT NULL CHECK (kind IN ('dau-ky', 'xuong-lam', 'mua-ve', 'huy-nhap', 'ban', 'huy-don', 'dem-kho')),
  order_id integer REFERENCES orders(id),
  receipt_id integer REFERENCES stock_receipts(id),
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_moves_sku ON stock_moves (sku, created_at);
INSERT INTO stock_moves (sku, quantity, kind, order_id, receipt_id, created_by, created_at)
  SELECT sku, quantity, kind, order_id, receipt_id, created_by, created_at FROM (
    SELECT i.sku, i.quantity, 'mua-ve' AS kind, NULL::integer AS order_id, r.id AS receipt_id, r.created_by, r.created_at
      FROM stock_receipt_items i JOIN stock_receipts r ON r.id = i.receipt_id
    UNION ALL
    SELECT i.sku, -i.quantity, 'huy-nhap', NULL, r.id, NULL, r.cancelled_at
      FROM stock_receipt_items i JOIN stock_receipts r ON r.id = i.receipt_id WHERE r.cancelled_at IS NOT NULL
    UNION ALL
    SELECT i.sku, -i.quantity, 'ban', o.id, NULL, o.created_by, o.created_at
      FROM order_items i JOIN orders o ON o.id = i.order_id
    UNION ALL
    SELECT i.sku, i.quantity, 'huy-don', o.id, NULL, NULL, o.cancelled_at
      FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.cancelled_at IS NOT NULL
    UNION ALL
    SELECT sku, quantity_after - quantity_before, 'dem-kho', NULL, NULL, created_by, created_at FROM stock_counts
  ) cu ORDER BY created_at;
INSERT INTO stock_moves (sku, quantity, kind, note, created_at)
  SELECT sku, COALESCE(s.quantity, 0) - COALESCE(m.quantity, 0), 'dau-ky', 'Chuyển từ số tồn cũ', COALESCE(m.first_at - interval '1 second', now())
  FROM stock s FULL JOIN (SELECT sku, sum(quantity) AS quantity, min(created_at) AS first_at FROM stock_moves GROUP BY sku) m USING (sku)
  WHERE COALESCE(s.quantity, 0) <> COALESCE(m.quantity, 0);
DROP TABLE stock;
DROP TABLE stock_counts;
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
