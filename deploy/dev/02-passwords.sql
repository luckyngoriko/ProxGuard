-- Set passwords for roles (run after schema creation)
-- This script should be named to run after 01-schema.sql
ALTER ROLE proxguard_sim WITH PASSWORD 'simpass';
ALTER ROLE proxguard_prod WITH PASSWORD 'prodpass';
ALTER ROLE proxguard_ro WITH PASSWORD 'ropass';