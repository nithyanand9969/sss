CREATE TABLE IF NOT EXISTS contact_enquiries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  company VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  vessel VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  requirements TEXT NOT NULL,
  source_hash CHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  mailed_to_at DATETIME NULL,
  acknowledged_at DATETIME NULL,
  INDEX rate_limit (source_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
