-- Restricted operator output. Run as a read-only role against one verified branch.
-- These are review counts, not approval to erase or proof of a retention breach.
SELECT 'account' AS category, count(*) AS total, count(*) FILTER (
  WHERE access_token IS NOT NULL OR refresh_token IS NOT NULL OR id_token IS NOT NULL
) AS review FROM public.account
UNION ALL SELECT 'session', count(*), count(*) FILTER (WHERE expires_at <= now()) FROM public.session
UNION ALL SELECT 'verification', count(*), count(*) FILTER (WHERE expires_at <= now()) FROM public.verification
UNION ALL SELECT 'progress_merge_events', count(*), count(*) FILTER (
  WHERE created_at < now() - interval '30 days'
) FROM public.progress_merge_events
UNION ALL SELECT 'billing_events', count(*), count(*) FILTER (
  WHERE user_id IS NULL OR payload <> '{}'::jsonb
) FROM public.billing_events
UNION ALL SELECT 'email_events', count(*), count(*) FILTER (
  WHERE user_id IS NULL OR payload <> '{}'::jsonb OR occurred_at < now() - interval '30 days'
) FROM public.email_events
UNION ALL SELECT 'subscriptions', count(*), count(*) FILTER (
  WHERE raw_payload <> '{}'::jsonb
) FROM public.subscriptions
UNION ALL SELECT 'user', count(*), NULL FROM public."user"
UNION ALL SELECT 'practice_seeds', count(*), NULL FROM public.practice_seeds
UNION ALL SELECT 'user_progress', count(*), NULL FROM public.user_progress
UNION ALL SELECT 'user_entitlements', count(*), NULL FROM public.user_entitlements
UNION ALL SELECT 'certificates', count(*), NULL FROM public.certificates
ORDER BY category;
