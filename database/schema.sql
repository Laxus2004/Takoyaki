CREATE DATABASE IF NOT EXISTS takoyaki_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE takoyaki_db;

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_code VARCHAR(32) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  delivery_address VARCHAR(500) NOT NULL,
  landmark VARCHAR(255) NULL,
  payment_method ENUM('cash') NOT NULL DEFAULT 'cash',
  total_amount DECIMAL(10, 2) UNSIGNED NOT NULL,
  status ENUM('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')
    NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_order_code (order_code),
  KEY idx_orders_status_created (status, created_at),
  KEY idx_orders_phone (phone)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  flavor_id VARCHAR(80) NOT NULL,
  flavor_name VARCHAR(120) NOT NULL,
  piece_count TINYINT UNSIGNED NOT NULL,
  addons JSON NOT NULL,
  unit_price DECIMAL(10, 2) UNSIGNED NOT NULL,
  quantity SMALLINT UNSIGNED NOT NULL,
  line_total DECIMAL(10, 2) UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_items_order_id (order_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- Useful query for viewing complete orders:
SELECT
  o.order_code,
  o.customer_name,
  o.phone,
  o.delivery_address,
  o.landmark,
  o.total_amount,
  o.status,
  o.created_at,
  i.flavor_name,
  i.piece_count,
  i.addons,
  i.unit_price,
  i.quantity,
  i.line_total
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.id
ORDER BY o.created_at DESC, i.id ASC;
