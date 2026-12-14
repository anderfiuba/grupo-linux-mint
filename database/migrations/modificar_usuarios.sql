
ALTER TABLE usuarios
RENAME COLUMN password_hash TO password;

ALTER TABLE usuarios
ALTER COLUMN password TYPE VARCHAR(100);
