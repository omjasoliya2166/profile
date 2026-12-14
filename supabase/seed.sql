-- =====================================================================
-- Initial content, taken only from the details you supplied.
-- Run AFTER schema.sql. Safe to re-run: it only inserts when tables are empty.
-- =====================================================================

insert into public.profiles (full_name, title, hero_intro, about, email, linkedin_url, github_url, leetcode_username)
select
  'Om Jasoliya',
  'M.Sc. Information Technology Student | Software Developer | Problem Solver',
  'Hi, I''m Om Jasoliya. I am an Information Technology student passionate about software development, problem-solving, full-stack development, and AI-powered applications. I enjoy building practical applications that solve real-world problems and continuously improving my technical skills.',
  'I am an Information Technology student with a strong interest in building software that is useful in the real world. My work spans full-stack web development, data structures and algorithms, artificial intelligence and machine learning, and system design. I like taking an idea from a rough problem statement to a working application, and I use competitive problem solving to keep my fundamentals sharp.',
  'omjasoliya21@gmail.com',
  'https://www.linkedin.com/in/om-jasoliya-2b4596348',
  'https://github.com/omjasoliya2166',
  'omjasoliya21'
where not exists (select 1 from public.profiles);

insert into public.site_settings (seo_title, seo_description)
select
  'Om Jasoliya | Software Developer',
  'Portfolio of Om Jasoliya, an M.Sc. Information Technology student and software developer building full-stack and AI-powered applications.'
where not exists (select 1 from public.site_settings);

-- Education (dates intentionally left empty: edit them in the admin dashboard)
insert into public.education (institution, qualification, score_label, score_value, location, display_order)
select * from (values
  ('Gujarat University', 'M.Sc. Information Technology', 'CPI', '7.45', 'Ahmedabad, Gujarat', 1),
  ('Ashadeep Vidhyalaya (GHSEB)', 'Class 12', 'Percentage', '94.14%', 'Surat, Gujarat', 2),
  ('Ashadeep Vidhyalaya (GSEB)', 'Class 10', 'Percentage', '77.5%', 'Surat, Gujarat', 3)
) as v(institution, qualification, score_label, score_value, location, display_order)
where not exists (select 1 from public.education);

-- Skill categories and skills (no proficiency values: set them in the dashboard if wanted)
insert into public.skill_categories (name, display_order)
select * from (values
  ('Programming Languages', 1),
  ('Frontend', 2),
  ('Backend', 3),
  ('Databases and Cloud', 4),
  ('Developer Tools', 5),
  ('Soft Skills', 6)
) as v(name, display_order)
where not exists (select 1 from public.skill_categories);

insert into public.skills (category_id, name, icon, display_order)
select c.id, s.name, s.icon, s.ord
from (values
  ('Programming Languages','C','code',1),
  ('Programming Languages','C++','code',2),
  ('Programming Languages','Python','code',3),
  ('Programming Languages','Java','code',4),
  ('Programming Languages','JavaScript','code',5),
  ('Programming Languages','SQL','database',6),
  ('Programming Languages','PHP','code',7),
  ('Frontend','React.js','atom',1),
  ('Frontend','HTML','globe',2),
  ('Frontend','CSS','palette',3),
  ('Frontend','Tailwind CSS','palette',4),
  ('Frontend','Bootstrap','layout',5),
  ('Backend','Node.js','server',1),
  ('Backend','Express.js','server',2),
  ('Backend','Flask','server',3),
  ('Databases and Cloud','MongoDB','database',1),
  ('Databases and Cloud','MySQL','database',2),
  ('Databases and Cloud','Firebase','flame',3),
  ('Databases and Cloud','Render','cloud',4),
  ('Developer Tools','Git','git',1),
  ('Developer Tools','Postman','send',2),
  ('Developer Tools','VS Code','code',3),
  ('Developer Tools','Linux Shell','terminal',4),
  ('Soft Skills','Team Collaboration','users',1),
  ('Soft Skills','Leadership','flag',2),
  ('Soft Skills','Problem Solving','puzzle',3),
  ('Soft Skills','Communication','message',4),
  ('Soft Skills','Time Management','clock',5)
) as s(cat, name, icon, ord)
join public.skill_categories c on c.name = s.cat
where not exists (select 1 from public.skills);

-- Projects (no GitHub/live URLs: add real ones in the dashboard, buttons stay hidden until then)
insert into public.projects (title, description, features, technologies, is_featured, display_order)
select * from (values
  ('Care Companion',
   'A full-stack hospital management platform with role-based dashboards for patients, doctors, and administrators.',
   array['Appointment scheduling','Prescription management','Billing','Patient records','AI-powered healthcare assistant using Google Gemini','Real-time doctor-patient communication using Socket.IO','JWT authentication','REST APIs'],
   array['React.js','Node.js','Express.js','MongoDB','Socket.IO','Google Gemini'],
   true, 1),
  ('House Price Prediction',
   'An Airbnb price prediction application that estimates nightly rental prices based on property attributes, location, amenities, and host-related features.',
   array['Machine learning prediction','XGBoost Regressor','Target Encoding','StandardScaler','REST API integration','USD and INR price predictions'],
   array['React.js','Flask','Python','XGBoost','HTML','CSS','JavaScript'],
   true, 2)
) as v(title, description, features, technologies, is_featured, display_order)
where not exists (select 1 from public.projects);

-- Achievements
insert into public.achievements (title, display_order)
select * from (values
  ('Secured 99 percentile in CMAT with a score of 250 out of 400.', 1),
  ('Scored 165 in CUET.', 2),
  ('Member of Microsoft Student Technical Club (MSTC), 2026–2027.', 3)
) as v(title, display_order)
where not exists (select 1 from public.achievements);

-- =====================================================================
-- AUTHORIZE YOUR ADMIN ACCOUNT
-- 1) Dashboard > Authentication > Users > Add user > create the account
--    (email + strong password, tick "Auto Confirm User").
-- 2) Run the statement below with the SAME email.
-- 3) Dashboard > Authentication > Sign In / Providers > turn OFF
--    "Allow new users to sign up" so nobody else can create accounts.
-- =====================================================================
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'omjasoliya21@gmail.com'
-- on conflict do nothing;
