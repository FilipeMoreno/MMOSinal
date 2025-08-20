-- Fix security warnings by setting proper search_path for functions
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_license_key()
RETURNS TEXT 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN upper(
    substring(gen_random_uuid()::text from 1 for 8) || '-' ||
    substring(gen_random_uuid()::text from 1 for 8) || '-' ||
    substring(gen_random_uuid()::text from 1 for 8) || '-' ||
    substring(gen_random_uuid()::text from 1 for 8)
  );
END;
$$;