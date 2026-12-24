-- Member of the Month was removed from the app: it showed invented people,
-- and admins had no way to edit it. Drop what stored it.

ALTER TABLE public.club_staff DROP COLUMN IF EXISTS is_month_star;
ALTER TABLE public.club_staff DROP COLUMN IF EXISTS quote;

UPDATE public.clubs SET spotlight = spotlight - 'memberOfMonth' WHERE spotlight ? 'memberOfMonth';
