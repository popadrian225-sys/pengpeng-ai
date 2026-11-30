-- ============================================================================
-- 砰砰AI (PengPeng AI) - Supabase PostgreSQL 数据库 Schema & RLS 安全策略
-- 在 Supabase 控制台 -> SQL Editor 中一次性执行即可完成建表
-- ============================================================================

-- 1. 用户档案表（自动与 auth.users 同步）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- 新用户注册时自动创建 profile
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'user_name',
      new.raw_user_meta_data->>'full_name',
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 辅助函数：判断当前用户是否为管理员
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 2. AI 实时资讯表
create table if not exists public.news_items (
  id uuid primary key default gen_random_uuid(),
  source_url text unique not null,
  source_name text not null,
  title text not null,
  title_zh text,
  summary_zh text,
  signal_type text not null default 'news'
    check (signal_type in ('model_release', 'open_source', 'free_perk', 'tool', 'paper', 'news')),
  tags text[] not null default '{}',
  published_at timestamptz not null default now(),
  fetched_at timestamptz not null default now(),
  upvotes int not null default 0,
  is_featured boolean not null default false,
  status text not null default 'published' check (status in ('published', 'hidden'))
);

create index if not exists idx_news_published_at on public.news_items (published_at desc);
create index if not exists idx_news_signal_type on public.news_items (signal_type);

-- 3. Token 羊毛表
create table if not exists public.token_deals (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  title text not null,
  quota_text text not null,
  estimated_value_usd numeric(10, 2),
  requirements text[] not null default '{}',
  cycle text not null default 'once' check (cycle in ('once', 'daily', 'weekly', 'monthly')),
  claim_url text not null,
  description text,
  valid_votes int not null default 0,
  expired_votes int not null default 0,
  status text not null default 'approved' check (status in ('approved', 'pending', 'expired')),
  submitted_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_deals_status on public.token_deals (status, verified_at desc);

-- 4. 用户个人羊毛卡册打卡表
create table if not exists public.user_deal_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  deal_id uuid not null references public.token_deals(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  unique (user_id, deal_id)
);

-- 5. 主流模型额度重置监控表
create table if not exists public.reset_monitors (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  product_name text not null,
  vendor text not null,
  plan_scope text not null,
  reset_type text not null check (reset_type in ('fixed_daily', 'fixed_weekly', 'fixed_monthly', 'rolling_window')),
  reset_rule_text text not null,
  next_reset_at timestamptz,
  rolling_hours int,
  status text not null default 'normal' check (status in ('normal', 'delayed', 'changed')),
  official_url text,
  announcements jsonb not null default '[]'::jsonb,
  confirm_ok_count int not null default 0,
  confirm_delay_count int not null default 0,
  updated_at timestamptz not null default now()
);

-- 6. 社区帖子表
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  node text not null check (node in ('deals', 'resets', 'tools', 'feedback')),
  title text not null,
  content text not null,
  related_news_id uuid references public.news_items(id) on delete set null,
  related_deal_id uuid references public.token_deals(id) on delete set null,
  likes_count int not null default 0,
  comments_count int not null default 0,
  is_pinned boolean not null default false,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_node_created on public.community_posts (node, is_pinned desc, created_at desc);

-- 7. 社区评论表
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  content text not null,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_post_created on public.community_comments (post_id, created_at asc);

-- 自动维护帖子评论数触发器
create or replace function public.sync_post_comments_count()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.community_posts
    set comments_count = comments_count + 1, updated_at = now()
    where id = new.post_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.community_posts
    set comments_count = greatest(0, comments_count - 1)
    where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_comments_count on public.community_comments;
create trigger trg_sync_comments_count
  after insert or delete on public.community_comments
  for each row execute procedure public.sync_post_comments_count();

-- ============================================================================
-- 行级安全策略 (RLS) - 防止未授权写入与越权修改
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.news_items enable row level security;
alter table public.token_deals enable row level security;
alter table public.user_deal_claims enable row level security;
alter table public.reset_monitors enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;

-- profiles
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- news_items
create policy "news_select_published" on public.news_items for select
  using (status = 'published' or public.is_admin());
create policy "news_admin_all" on public.news_items for all
  using (public.is_admin()) with check (public.is_admin());

-- token_deals
create policy "deals_select_visible" on public.token_deals for select
  using (status in ('approved', 'expired') or submitted_by = auth.uid() or public.is_admin());
create policy "deals_insert_user_pending" on public.token_deals for insert
  with check (auth.uid() is not null and status = 'pending' and submitted_by = auth.uid());
create policy "deals_admin_all" on public.token_deals for all
  using (public.is_admin()) with check (public.is_admin());

-- user_deal_claims
create policy "claims_own_all" on public.user_deal_claims for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reset_monitors
create policy "resets_select_all" on public.reset_monitors for select using (true);
create policy "resets_admin_all" on public.reset_monitors for all
  using (public.is_admin()) with check (public.is_admin());

-- community_posts
create policy "posts_select_published" on public.community_posts for select
  using (status = 'published' or author_id = auth.uid() or public.is_admin());
create policy "posts_insert_auth" on public.community_posts for insert
  with check (auth.uid() is not null and author_id = auth.uid() and is_pinned = false);
create policy "posts_update_own_or_admin" on public.community_posts for update
  using (author_id = auth.uid() or public.is_admin());
create policy "posts_delete_own_or_admin" on public.community_posts for delete
  using (author_id = auth.uid() or public.is_admin());

-- community_comments
create policy "comments_select_published" on public.community_comments for select
  using (status = 'published' or author_id = auth.uid() or public.is_admin());
create policy "comments_insert_auth" on public.community_comments for insert
  with check (auth.uid() is not null and author_id = auth.uid());
create policy "comments_delete_own_or_admin" on public.community_comments for delete
  using (author_id = auth.uid() or public.is_admin());

-- 8. 每日精选（AI 日报 & 昨日 GitHub 高星榜，支持外部定时任务幂等推送）
create table if not exists public.daily_digests (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('daily_report', 'github_hot')),
  report_date date not null,
  title text not null,
  summary text,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, report_date)
);

create index if not exists idx_digests_type_date on public.daily_digests (type, report_date desc);

alter table public.daily_digests enable row level security;
create policy "digests_select_all" on public.daily_digests for select using (true);
create policy "digests_admin_all" on public.daily_digests for all
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- 显式授予 Data API 角色表访问权限（兼容未勾选自动授权的新版 Supabase）
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
