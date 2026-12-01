 
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS agreements;
DROP TABLE IF EXISTS laptops;
DROP TABLE IF EXISTS guides;
DROP TABLE IF EXISTS customers;

CREATE TABLE customers (
  customer_id       VARCHAR(20)  PRIMARY KEY,
  organisation_name VARCHAR(200) NOT NULL,
  support_email     VARCHAR(200) NOT NULL,
  site              VARCHAR(100) NOT NULL
);

CREATE TABLE laptops (
  device_id        VARCHAR(20)  PRIMARY KEY,
  customer_id      VARCHAR(20)  NOT NULL,
  manufacturer     VARCHAR(100) NOT NULL,
  model            VARCHAR(100) NOT NULL,
  serial_number    VARCHAR(100) NOT NULL UNIQUE,
  operating_system VARCHAR(100) NOT NULL,
  site             VARCHAR(100) NOT NULL,
  status           VARCHAR(30)  NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE tickets (
  ticket_id   VARCHAR(20)  PRIMARY KEY,
  customer_id VARCHAR(20)  NOT NULL,
  device_id   VARCHAR(20)  NULL,             
  opened_at   DATETIME     NOT NULL,         
  title       VARCHAR(200) NOT NULL,
  description TEXT         NOT NULL,
  status      VARCHAR(30)  NOT NULL,
  resolution  TEXT         NULL,             
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
  FOREIGN KEY (device_id)   REFERENCES laptops(device_id)
);

CREATE TABLE agreements (
  agreement_id VARCHAR(30)  PRIMARY KEY,
  customer_id  VARCHAR(20)  NOT NULL,
  title        VARCHAR(200) NOT NULL,
  support_plan VARCHAR(50)  NOT NULL,
  valid_from   DATE         NOT NULL,
  valid_until  DATE         NOT NULL,        
  pdf_filename VARCHAR(200) NOT NULL,
  pdf_data     LONGBLOB     NOT NULL,        
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

 CREATE TABLE guides (
  guide_id        VARCHAR(20)  NOT NULL,
  version         VARCHAR(10)  NOT NULL,
  title           VARCHAR(200) NOT NULL,
  status          ENUM('published','draft','archived') NOT NULL,
  effective_from  DATE NULL,
  effective_until DATE NULL,
  content_md      MEDIUMTEXT   NOT NULL,
  PRIMARY KEY (guide_id, version),
  FULLTEXT KEY ft_guides (title, content_md)
);

CREATE INDEX idx_laptops_customer    ON laptops(customer_id);
CREATE INDEX idx_tickets_customer    ON tickets(customer_id);
CREATE INDEX idx_tickets_device      ON tickets(device_id);
CREATE INDEX idx_agreements_customer ON agreements(customer_id);