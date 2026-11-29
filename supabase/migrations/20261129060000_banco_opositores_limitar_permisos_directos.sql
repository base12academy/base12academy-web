-- El catálogo público solo necesita SELECT. Las escrituras pasan por el servidor.
revoke insert, update, delete, truncate, references, trigger, maintain
on public.opposition_calls, public.opposition_publications
from public, anon, authenticated;

-- La gestión de alertas y sus datos solo se consultan desde el servidor.
revoke all privileges
on public.opposition_subscribers, public.opposition_alerts, public.opposition_notification_log
from public, anon, authenticated;
