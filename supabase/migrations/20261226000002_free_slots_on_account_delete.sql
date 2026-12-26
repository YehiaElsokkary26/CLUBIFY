-- Deleting an account removes the student's rows through ON DELETE CASCADE, but
-- an interview slot they booked only had booked_by cleared: it stayed "booked"
-- by nobody and no one else could take it. Free it first.
CREATE FUNCTION public.free_interview_slots() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.interview_slots
     SET is_booked = false, booked_by = NULL, application_id = NULL
   WHERE booked_by = OLD.id;
  RETURN OLD;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.free_interview_slots() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_free_interview_slots
  BEFORE DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.free_interview_slots();
