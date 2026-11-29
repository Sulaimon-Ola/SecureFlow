CREATE TABLE products (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 1000),
  price_cents integer NOT NULL CHECK (price_cents BETWEEN 1 AND 10000000),
  stock integer NOT NULL CHECK (stock BETWEEN 0 AND 1000000),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  archived_at timestamptz
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key uuid NOT NULL UNIQUE,
  items_hash text NOT NULL,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status = 'confirmed'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_lines (
  order_id uuid REFERENCES orders(id) NOT NULL,
  product_id integer REFERENCES products(id) NOT NULL,
  product_name text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents > 0),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 100),
  PRIMARY KEY (order_id, product_id)
);
