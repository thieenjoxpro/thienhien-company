// Bảng bán hàng đúng như các bản đã phát hành trước khi có migration, chép nguyên để thử nâng cấp. Không sửa theo code mới.

/** M15 (merge 47649a0): chưa có phiếu nhập, chưa ghi lần đếm kho. */
export const M15_SCHEMA = `
CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  phone text,
  address text,
  kind text NOT NULL DEFAULT 'si' CHECK (kind IN ('le', 'si')),
  walk_in boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS customers_walk_in ON customers (walk_in) WHERE walk_in;
CREATE TABLE IF NOT EXISTS stock (
  sku text PRIMARY KEY,
  quantity numeric(14, 3) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  created_at timestamptz NOT NULL,
  subtotal bigint NOT NULL,
  discount bigint NOT NULL DEFAULT 0,
  total bigint NOT NULL,
  paid bigint NOT NULL DEFAULT 0,
  note text,
  created_by text,
  cancelled_at timestamptz
);
CREATE INDEX IF NOT EXISTS orders_customer ON orders (customer_id, created_at);
CREATE TABLE IF NOT EXISTS order_items (
  order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  line integer NOT NULL,
  sku text NOT NULL,
  name text NOT NULL,
  unit text NOT NULL,
  quantity numeric(14, 3) NOT NULL,
  unit_price bigint NOT NULL,
  amount bigint NOT NULL,
  PRIMARY KEY (order_id, line)
);
CREATE TABLE IF NOT EXISTS payments (
  id serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  order_id integer REFERENCES orders(id),
  amount bigint NOT NULL,
  note text,
  created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS payments_customer ON payments (customer_id, created_at);
INSERT INTO customers (name, kind, walk_in) SELECT 'Khách lẻ', 'le', true WHERE NOT EXISTS (SELECT 1 FROM customers WHERE walk_in)
`;

/** M16 (merge 93ac2f0): thêm phiếu nhập kho và lịch sử đếm kho. */
export const M16_SCHEMA = `
CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  phone text,
  address text,
  kind text NOT NULL DEFAULT 'si' CHECK (kind IN ('le', 'si')),
  walk_in boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS customers_walk_in ON customers (walk_in) WHERE walk_in;
CREATE TABLE IF NOT EXISTS stock (
  sku text PRIMARY KEY,
  quantity numeric(14, 3) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  created_at timestamptz NOT NULL,
  subtotal bigint NOT NULL,
  discount bigint NOT NULL DEFAULT 0,
  total bigint NOT NULL,
  paid bigint NOT NULL DEFAULT 0,
  note text,
  created_by text,
  cancelled_at timestamptz
);
CREATE INDEX IF NOT EXISTS orders_customer ON orders (customer_id, created_at);
CREATE TABLE IF NOT EXISTS order_items (
  order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  line integer NOT NULL,
  sku text NOT NULL,
  name text NOT NULL,
  unit text NOT NULL,
  quantity numeric(14, 3) NOT NULL,
  unit_price bigint NOT NULL,
  amount bigint NOT NULL,
  PRIMARY KEY (order_id, line)
);
CREATE TABLE IF NOT EXISTS payments (
  id serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  order_id integer REFERENCES orders(id),
  amount bigint NOT NULL,
  note text,
  created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS payments_customer ON payments (customer_id, created_at);
CREATE TABLE IF NOT EXISTS stock_receipts (
  id serial PRIMARY KEY,
  created_at timestamptz NOT NULL,
  supplier text,
  note text,
  total bigint NOT NULL DEFAULT 0,
  created_by text,
  cancelled_at timestamptz
);
CREATE TABLE IF NOT EXISTS stock_receipt_items (
  receipt_id integer NOT NULL REFERENCES stock_receipts(id) ON DELETE CASCADE,
  line integer NOT NULL,
  sku text NOT NULL,
  name text NOT NULL,
  unit text NOT NULL,
  quantity numeric(14, 3) NOT NULL,
  unit_cost bigint NOT NULL DEFAULT 0,
  amount bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (receipt_id, line)
);
CREATE INDEX IF NOT EXISTS stock_receipt_items_sku ON stock_receipt_items (sku);
CREATE TABLE IF NOT EXISTS stock_counts (
  id serial PRIMARY KEY,
  sku text NOT NULL,
  quantity_before numeric(14, 3) NOT NULL,
  quantity_after numeric(14, 3) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text
);
CREATE INDEX IF NOT EXISTS stock_counts_sku ON stock_counts (sku, created_at);
INSERT INTO customers (name, kind, walk_in) SELECT 'Khách lẻ', 'le', true WHERE NOT EXISTS (SELECT 1 FROM customers WHERE walk_in)
`;
