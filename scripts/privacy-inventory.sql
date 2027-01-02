-- Restricted operator output. Run as a read-only role against one verified branch.
-- These are review counts, not approval to erase or proof of a retention breach.
SELECT 'account' AS category, count(*) AS total, count(*) FILTER (
  WHERE access_token IS NOT NULL OR refresh_token IS NOT NULL OR id_token IS NOT NULL
) AS review FROM public.account
UNION ALL SELECT 'session', count(*), count(*) FILTER (WHERE expires_at <= now()) FROM public.session
UNION ALL SELECT 'verification', count(*), count(*) FILTER (WHERE expires_at <= now()) FROM public.verification
-- These seven user_id columns have no foreign key. A missing match includes
-- both absent and stale IDs. Combine flags so each row counts at most once.
UNION ALL SELECT 'progress_merge_events', count(*), count(*) FILTER (
  WHERE u.id IS NULL OR m.created_at < now() - interval '30 days'
) FROM public.progress_merge_events AS m
LEFT JOIN public."user" AS u ON u.id = m.user_id
UNION ALL SELECT 'billing_events', count(*), count(*) FILTER (
  WHERE u.id IS NULL OR b.payload <> '{}'::jsonb
) FROM public.billing_events AS b
LEFT JOIN public."user" AS u ON u.id = b.user_id
UNION ALL SELECT 'email_events', count(*), count(*) FILTER (
  WHERE u.id IS NULL OR e.payload <> '{}'::jsonb OR e.occurred_at < now() - interval '30 days'
) FROM public.email_events AS e
LEFT JOIN public."user" AS u ON u.id = e.user_id
UNION ALL SELECT 'subscriptions', count(*), count(*) FILTER (
  WHERE u.id IS NULL OR s.raw_payload <> '{}'::jsonb
) FROM public.subscriptions AS s
LEFT JOIN public."user" AS u ON u.id = s.user_id
UNION ALL SELECT 'user_progress', count(*), count(*) FILTER (WHERE u.id IS NULL)
FROM public.user_progress AS p LEFT JOIN public."user" AS u ON u.id = p.user_id
UNION ALL SELECT 'user_entitlements', count(*), count(*) FILTER (WHERE u.id IS NULL)
FROM public.user_entitlements AS t LEFT JOIN public."user" AS u ON u.id = t.user_id
UNION ALL SELECT 'certificates', count(*), count(*) FILTER (WHERE u.id IS NULL)
FROM public.certificates AS c LEFT JOIN public."user" AS u ON u.id = c.user_id
UNION ALL SELECT 'user', count(*), NULL FROM public."user"
UNION ALL SELECT 'practice_seeds', count(*), NULL FROM public.practice_seeds
ORDER BY category;
