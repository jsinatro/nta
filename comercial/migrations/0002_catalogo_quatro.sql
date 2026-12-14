-- Keep historical Prisma/Constelacao grants as records; only the four active
-- products are managed/served by the current portal. No automatic re-granting.
CREATE TABLE grants_v2 (
 user_id TEXT NOT NULL REFERENCES users(id),
 tool TEXT NOT NULL CHECK(tool IN ('atlas','crivo','nexo','ponte','prisma','constelacao')),
 granted_at INTEGER NOT NULL, order_ref TEXT NOT NULL DEFAULT '', PRIMARY KEY(user_id,tool)
);
INSERT INTO grants_v2(user_id,tool,granted_at,order_ref)
 SELECT user_id,tool,granted_at,order_ref FROM grants;
DROP TABLE grants;
ALTER TABLE grants_v2 RENAME TO grants;
