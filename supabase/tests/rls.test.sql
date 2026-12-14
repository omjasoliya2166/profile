-- RLS test matrix. NOT for your production database.
-- It creates fake users and rows. Run it against a scratch Postgres that has the Supabase
-- roles (anon, authenticated, service_role) plus auth/storage stubs, after schema.sql + seed.sql.
-- Every line prints PASS or FAIL. Expected: all PASS, except that "anon read leetcode_stats"
-- reports FAIL on an empty table (it only means there are no rows yet) and re-running the file
-- reports a unique-violation on the service_role insert.
\set QUIET on
\set ON_ERROR_STOP off
insert into auth.users(id,email) values ('11111111-1111-1111-1111-111111111111','admin@x.dev'),('22222222-2222-2222-2222-222222222222','stranger@x.dev');
insert into admin_users(user_id) values ('11111111-1111-1111-1111-111111111111');
-- unpublished rows for visibility checks
insert into projects(title,is_published) values ('HIDDEN PROJECT', false);
insert into certificates(title,issuer,file_url,file_path,file_type,is_published) values ('Hidden cert','X','u','p','pdf',false);

create or replace function t(label text, sql text, expect text) returns void language plpgsql as $$
declare r text;
begin
  begin
    execute sql;
    get diagnostics r = row_count;
    r := 'ok rows=' || r;
  exception when others then r := 'DENIED(' || sqlstate || ')';
  end;
  raise notice '% % -> % [expected %]', case when (expect='allow' and r like 'ok%' and r <> 'ok rows=0') or (expect='deny' and (r like 'DENIED%' or r='ok rows=0')) then 'PASS' else 'FAIL' end, label, r, expect;
end $$;
grant execute on function t(text,text,text) to anon, authenticated;

-- ===== ANON =====
set role anon; select set_config('request.jwt.claim.sub','',false);
select t('anon read profiles',  'select * from profiles','allow');
select t('anon read leetcode_stats', 'select * from leetcode_stats','allow') ;
select t('anon read published projects only', 'select 1 from projects where is_published','allow');
select t('anon cannot see unpublished project', 'select 1 from projects where title=''HIDDEN PROJECT''','deny');
select t('anon cannot see unpublished cert', 'select 1 from certificates where title=''Hidden cert''','deny');
select t('anon cannot read contact_messages', 'select * from contact_messages','deny');
select t('anon can submit contact message', $$insert into contact_messages(name,email,subject,message) values ('A','a@b.co','Hi','hello there friend')$$,'allow');
select t('anon cannot insert pre-read message', $$insert into contact_messages(name,email,subject,message,is_read) values ('A','a@b.co','Hi','hello there friend',true)$$,'deny');
select t('anon rejects bad email', $$insert into contact_messages(name,email,subject,message) values ('A','nope','Hi','hello there friend')$$,'deny');
select t('anon rejects short message', $$insert into contact_messages(name,email,subject,message) values ('A','a@b.co','Hi','x')$$,'deny');
select t('anon cannot update profile', $$update profiles set full_name='HACKED'$$,'deny');
select t('anon cannot delete projects', 'delete from projects','deny');
select t('anon cannot insert skill', $$insert into skills(category_id,name) select id,'x' from skill_categories limit 1$$,'deny');
select t('anon cannot insert leetcode_stats', $$insert into leetcode_stats(username,data) values ('omjasoliya21','{"fake":1}')$$,'deny');
select t('anon cannot read admin_users', 'select * from admin_users','deny');
select t('anon cannot call admin_overview', 'select admin_overview()','deny');
select t('anon cannot self-add to admin_users', $$insert into admin_users(user_id) values ('22222222-2222-2222-2222-222222222222')$$,'deny');
select t('anon cannot upload to storage', $$insert into storage.objects(bucket_id,name) values ('resumes','evil.pdf')$$,'deny');
reset role;

-- ===== AUTHENTICATED NON-ADMIN =====
set role authenticated; select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
select t('stranger cannot read messages', 'select * from contact_messages','deny');
select t('stranger cannot see unpublished project', 'select 1 from projects where title=''HIDDEN PROJECT''','deny');
select t('stranger cannot update profile', $$update profiles set full_name='HACKED'$$,'deny');
select t('stranger cannot insert project', $$insert into projects(title) values ('evil')$$,'deny');
select t('stranger cannot delete achievements', 'delete from achievements','deny');
select t('stranger cannot delete message', 'delete from contact_messages','deny');
select t('stranger cannot self-add admin', $$insert into admin_users(user_id) values ('22222222-2222-2222-2222-222222222222')$$,'deny');
select t('stranger cannot call admin_overview', 'select admin_overview()','deny');
select t('stranger cannot upload to storage', $$insert into storage.objects(bucket_id,name) values ('certificates','evil.pdf')$$,'deny');
reset role;

-- ===== ADMIN =====
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
select t('admin reads messages', 'select * from contact_messages','allow');
select t('admin sees unpublished project', 'select 1 from projects where title=''HIDDEN PROJECT''','allow');
select t('admin sees unpublished cert', 'select 1 from certificates where title=''Hidden cert''','allow');
select t('admin marks message read', 'update contact_messages set is_read=true','allow');
select t('admin updates profile', $$update profiles set title=title$$,'allow');
select t('admin inserts project', $$insert into projects(title) values ('new')$$,'allow');
select t('admin deletes project', $$delete from projects where title='new'$$,'allow');
select t('admin overview works', 'select admin_overview()','allow');
select t('admin uploads to storage', $$insert into storage.objects(bucket_id,name) values ('resumes','cv.pdf')$$,'allow');
select t('admin cannot forge leetcode stats from browser', $$insert into leetcode_stats(username,data) values ('omjasoliya21','{"fake":1}')$$,'deny');
select t('admin rejects invalid proficiency', $$insert into skills(category_id,name,proficiency) select id,'z',150 from skill_categories limit 1$$,'deny');
select t('admin rejects non-https linkedin', $$update profiles set linkedin_url='javascript:alert(1)'$$,'deny');
select t('admin rejects javascript: project url', $$insert into projects(title,live_url) values ('p','javascript:alert(1)')$$,'deny');
reset role;

-- ===== service role (edge function) =====
set role service_role;
select t('service_role writes leetcode_stats', $$insert into leetcode_stats(username,data) values ('omjasoliya21','{"ok":1}')$$,'allow');
reset role;
