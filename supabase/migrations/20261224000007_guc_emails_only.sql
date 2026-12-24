-- Related to security fix #3 (step B3, email verification): the API only lets GUC
-- addresses sign up, but Supabase Auth itself accepts sign-ups with any
-- email through the public anon key, which skips the API. Those accounts
-- get the "authenticated" role and could follow clubs, apply and post
-- feedback. Auth now refuses non-GUC addresses at the database, for new
-- accounts and for email changes.

CREATE OR REPLACE FUNCTION public.require_guc_email()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.email IS NULL OR NEW.email !~* '^[^@\s]+@(student\.)?guc\.edu\.eg$' THEN
    RAISE EXCEPTION 'Only GUC email addresses can have an account' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.require_guc_email() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS require_guc_email ON auth.users;
CREATE TRIGGER require_guc_email
  BEFORE INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.require_guc_email();
