-- Move legacy-created utility tables from public into unified cic_web schema
ALTER TABLE IF EXISTS public.cic_email_logs SET SCHEMA cic_web;
ALTER TABLE IF EXISTS public.cic_system_integrations SET SCHEMA cic_web;
