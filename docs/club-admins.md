# Club admins

How to give a club its admin on the live database, and how to hand over each year.
You do all of it in the Supabase dashboard. You never need to know or send a password.

Set the database up first (see "Put it online" in the README).

## Give a club an admin

1. Ask the officer for their GUC email.
2. If they haven't signed up in the app: **Authentication → Users → Add user → Create new
   user**. Type their email and any long random password (don't keep it), and tick **Auto
   Confirm User**.
3. In the **SQL Editor**, run this with their email and club:

   ```sql
   select admin_tools.add_club_admin('name@student.guc.edu.eg', 'mun');
   ```

   Club names: `athar`, `ayb`, `cura`, `ieee`, `innovators`, `insider`, `inspire`, `mun`,
   `revive`, `tedx`, `vgs`.
4. Send them this:

   > Open Clubify, choose **Admin**, enter your GUC email and tap **Forgot password?**
   > Open the email, choose a password, then sign in on the **Admin** tab.
   > Put your name in **My Profile**: your posts are signed with it.

A club can have several admins: repeat for each.

**An account is either a student or a club admin, not both.** While someone is an admin
they can't follow or apply to clubs with that account. Nothing is deleted: it all comes back
when the role is removed.

## Hand over to a new officer

Add the new one as above, then remove the old one:

```sql
select admin_tools.remove_club_admin('name@student.guc.edu.eg');
```

Their access to the club stops at once, and they're a student again.

## See who runs each club

```sql
select * from admin_tools.club_admins;
```

A club with an empty email has no admin yet.

## If something goes wrong

| Message | What to do |
|---|---|
| "Database error creating new user" | The address isn't a GUC one. Only GUC emails can have accounts. |
| "There is no account for …" | Do step 2, or check the spelling. |
| "… is not confirmed yet" | They signed up but haven't opened the emailed link. Ask them to. |
| "… already runs …" | One account runs one club. Remove it from the other one first. |

## Who can add university events

Bazaars, career fairs, concerts and tryouts belong to no club. Only the people you name
can add them; it gives no rights over any club. They sign up and confirm their email in the
app first, then you run this in the **SQL Editor**:

```sql
select admin_tools.add_event_editor('name@student.guc.edu.eg');
```

To take it back:

```sql
select admin_tools.remove_event_editor('name@student.guc.edu.eg');
```
