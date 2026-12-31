-- =============================================================================
-- AcadeOS — Multi-Tenant PostgreSQL Row Level Security (RLS) Policies
-- Apply in Supabase SQL Editor AFTER running `prisma db push` or `prisma migrate`.
-- Follows Supabase Postgres Best Practices:
--   * SECURITY DEFINER helper functions placed in non-exposed `private` schema
--   * Explicit `set search_path = ''` and `(select auth.uid())` caching
--   * Strict `organization_id` tenant isolation on all 14 domain tables
--   * Public QR verification & Portfolio lookup exposed ONLY via safe RPCs
-- =============================================================================

create schema if not exists private;

-- -----------------------------------------------------------------------------
-- 1. Private Security Definer Helpers
-- -----------------------------------------------------------------------------

create or replace function private.current_org_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.organization_id
  from public.profiles p
  where p.id = (select auth.uid());
$$;

create or replace function private.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid());
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select private.current_role()) = 'SUPER_ADMIN', false);
$$;

create or replace function private.is_org_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select private.current_role()) in ('SUPER_ADMIN', 'ORG_ADMIN'), false);
$$;

create or replace function private.is_org_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select private.current_role()) in ('SUPER_ADMIN', 'ORG_ADMIN', 'STAFF'), false);
$$;

create or replace function private.is_org_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select private.current_role()) in ('SUPER_ADMIN', 'ORG_ADMIN', 'STAFF', 'ADVISOR'), false);
$$;

revoke execute on function private.current_org_id() from PUBLIC, anon;
revoke execute on function private.current_role() from PUBLIC, anon;
revoke execute on function private.is_super_admin() from PUBLIC, anon;
revoke execute on function private.is_org_admin() from PUBLIC, anon;
revoke execute on function private.is_org_staff() from PUBLIC, anon;
revoke execute on function private.is_org_reviewer() from PUBLIC, anon;

grant execute on function private.current_org_id() to authenticated;
grant execute on function private.current_role() to authenticated;
grant execute on function private.is_super_admin() to authenticated;
grant execute on function private.is_org_admin() to authenticated;
grant execute on function private.is_org_staff() to authenticated;
grant execute on function private.is_org_reviewer() to authenticated;

-- -----------------------------------------------------------------------------
-- 2. Enable RLS on ALL 15 Tables
-- -----------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.departments enable row level security;
alter table public.academic_classes enable row level security;
alter table public.profiles enable row level security;
alter table public.procedure_templates enable row level security;
alter table public.service_requests enable row level security;
alter table public.request_audit_logs enable row level security;
alter table public.issued_documents enable row level security;
alter table public.academic_terms enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.research_achievements enable row level security;
alter table public.competency_snapshots enable row level security;
alter table public.career_opportunities enable row level security;
alter table public.early_warning_alerts enable row level security;

-- -----------------------------------------------------------------------------
-- 3. Multi-Tenant & Identity Policies
-- -----------------------------------------------------------------------------

-- organizations
create policy orgs_select on public.organizations
  for select to authenticated
  using ((select private.is_super_admin()) or id = (select private.current_org_id()));

create policy orgs_super_manage on public.organizations
  for all to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));

create policy orgs_admin_update_own on public.organizations
  for update to authenticated
  using (id = (select private.current_org_id()) and (select private.is_org_admin()))
  with check (id = (select private.current_org_id()) and (select private.is_org_admin()));

-- departments
create policy dept_select_org on public.departments
  for select to authenticated
  using ((select private.is_super_admin()) or organization_id = (select private.current_org_id()));

create policy dept_admin_manage on public.departments
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_admin())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_admin())));

-- academic_classes
create policy classes_select_org on public.academic_classes
  for select to authenticated
  using ((select private.is_super_admin()) or organization_id = (select private.current_org_id()));

create policy classes_admin_manage on public.academic_classes
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_admin())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_admin())));

-- profiles
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    (select private.is_super_admin())
    or id = (select auth.uid())
    or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer()))
  );

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and organization_id = (select private.current_org_id())
    and role = (select private.current_role())
  );

create policy profiles_admin_manage on public.profiles
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_admin())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_admin())));

-- -----------------------------------------------------------------------------
-- 4. Digital One-Stop Service Policies
-- -----------------------------------------------------------------------------

-- procedure_templates
create policy proc_select_org on public.procedure_templates
  for select to authenticated
  using ((select private.is_super_admin()) or organization_id = (select private.current_org_id()));

create policy proc_staff_manage on public.procedure_templates
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

-- service_requests
create policy req_select on public.service_requests
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (
      organization_id = (select private.current_org_id())
      and (student_id = (select auth.uid()) or (select private.is_org_reviewer()))
    )
  );

create policy req_student_insert on public.service_requests
  for insert to authenticated
  with check (
    organization_id = (select private.current_org_id())
    and student_id = (select auth.uid())
  );

create policy req_student_update_own on public.service_requests
  for update to authenticated
  using (
    organization_id = (select private.current_org_id())
    and student_id = (select auth.uid())
    and status in ('DRAFT', 'NEED_REVISION')
  )
  with check (
    organization_id = (select private.current_org_id())
    and student_id = (select auth.uid())
    and status in ('DRAFT', 'SUBMITTED', 'IN_REVIEW')
  );

create policy req_staff_update on public.service_requests
  for update to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer())));

-- request_audit_logs
create policy audit_select on public.request_audit_logs
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (
      organization_id = (select private.current_org_id())
      and (
        (select private.is_org_reviewer())
        or exists (
          select 1 from public.service_requests r
          where r.id = request_id and r.student_id = (select auth.uid())
        )
      )
    )
  );

create policy audit_insert on public.request_audit_logs
  for insert to authenticated
  with check (
    organization_id = (select private.current_org_id())
    and actor_id = (select auth.uid())
  );

-- issued_documents
create policy docs_select on public.issued_documents
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (
      organization_id = (select private.current_org_id())
      and (
        (select private.is_org_reviewer())
        or exists (
          select 1 from public.service_requests r
          where r.id = request_id and r.student_id = (select auth.uid())
        )
      )
    )
  );

create policy docs_staff_manage on public.issued_documents
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

-- -----------------------------------------------------------------------------
-- 5. Academics, Research, Competency, Career & Early Warning Policies
-- -----------------------------------------------------------------------------

create policy terms_select on public.academic_terms
  for select to authenticated
  using ((select private.is_super_admin()) or organization_id = (select private.current_org_id()));

create policy terms_staff_manage on public.academic_terms
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

create policy courses_select on public.courses
  for select to authenticated
  using ((select private.is_super_admin()) or organization_id = (select private.current_org_id()));

create policy courses_staff_manage on public.courses
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

create policy enroll_select on public.enrollments
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (organization_id = (select private.current_org_id()) and (student_id = (select auth.uid()) or (select private.is_org_reviewer())))
  );

create policy enroll_staff_manage on public.enrollments
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

create policy research_select on public.research_achievements
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (organization_id = (select private.current_org_id()) and (student_id = (select auth.uid()) or (select private.is_org_reviewer())))
  );

create policy research_student_insert on public.research_achievements
  for insert to authenticated
  with check (
    organization_id = (select private.current_org_id())
    and student_id = (select auth.uid())
    and is_verified = false
  );

create policy research_reviewer_manage on public.research_achievements
  for update to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer())));

create policy snap_select on public.competency_snapshots
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (organization_id = (select private.current_org_id()) and (student_id = (select auth.uid()) or (select private.is_org_reviewer())))
  );

create policy snap_staff_manage on public.competency_snapshots
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

create policy career_select on public.career_opportunities
  for select to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (is_active or (select private.is_org_staff()))));

create policy career_staff_manage on public.career_opportunities
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_staff())));

create policy alert_select on public.early_warning_alerts
  for select to authenticated
  using (
    (select private.is_super_admin())
    or (organization_id = (select private.current_org_id()) and (student_id = (select auth.uid()) or (select private.is_org_reviewer())))
  );

create policy alert_reviewer_manage on public.early_warning_alerts
  for all to authenticated
  using ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer())))
  with check ((select private.is_super_admin()) or (organization_id = (select private.current_org_id()) and (select private.is_org_reviewer())));

-- -----------------------------------------------------------------------------
-- 6. Safe Public RPCs (QR Verification & Shareable Career Portfolio)
-- -----------------------------------------------------------------------------

create or replace function public.verify_issued_document(p_code text)
returns table (
  document_code text,
  organization_name text,
  organization_slug text,
  procedure_name text,
  student_name text,
  student_code text,
  issued_at timestamptz,
  is_revoked boolean,
  revoked_reason text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.document_code,
    o.name as organization_name,
    o.slug as organization_slug,
    t.name as procedure_name,
    p.full_name as student_name,
    p.user_code as student_code,
    d.issued_at,
    d.is_revoked,
    d.revoked_reason
  from public.issued_documents d
  join public.organizations o on o.id = d.organization_id
  join public.service_requests r on r.id = d.request_id
  join public.procedure_templates t on t.id = r.template_id
  join public.profiles p on p.id = r.student_id
  where d.document_code = p_code
  limit 1;
$$;

create or replace function public.get_public_portfolio(p_token text)
returns table (
  organization_name text,
  full_name text,
  user_code text,
  foundation_score numeric,
  major_score numeric,
  public_admin_score numeric,
  digital_skill_score numeric,
  research_score numeric,
  overall_score numeric,
  computed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    o.name as organization_name,
    p.full_name,
    p.user_code,
    s.foundation_score,
    s.major_score,
    s.public_admin_score,
    s.digital_skill_score,
    s.research_score,
    s.overall_score,
    s.computed_at
  from public.profiles p
  join public.organizations o on o.id = p.organization_id
  join lateral (
    select cs.*
    from public.competency_snapshots cs
    where cs.student_id = p.id
    order by cs.computed_at desc
    limit 1
  ) s on true
  where p.portfolio_token = p_token
    and p.is_portfolio_public = true
  limit 1;
$$;

grant execute on function public.verify_issued_document(text) to anon, authenticated;
grant execute on function public.get_public_portfolio(text) to anon, authenticated;
