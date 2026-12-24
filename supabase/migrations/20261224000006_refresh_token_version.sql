-- Security fix #11 (docs/audit/01_security_fix_plan.md, step B1).
--
-- The API's 7-day refresh tokens couldn't be revoked: logging out only
-- cleared the cookie, and a stolen token kept working, even after a
-- password change. Each refresh token now carries the user's token_version,
-- and the API refuses it once the number has moved on. The number goes up
-- when the user logs out (in the API) and whenever their password changes
-- (trigger below, whatever changed it).
--
-- token_version isn't in the column grants from 20261224000001, so users
-- can't change it themselves.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.bump_token_version_on_password_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.encrypted_password IS DISTINCT FROM OLD.encrypted_password THEN
    UPDATE public.profiles SET token_version = token_version + 1 WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.bump_token_version_on_password_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_password_change ON auth.users;
CREATE TRIGGER on_auth_user_password_change
  AFTER UPDATE OF encrypted_password ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.bump_token_version_on_password_change();
