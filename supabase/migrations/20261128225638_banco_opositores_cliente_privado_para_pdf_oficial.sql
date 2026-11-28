create schema if not exists opposition_worker_http;
revoke all on schema opposition_worker_http from public, anon, authenticated, service_role;
create extension if not exists http with schema opposition_worker_http;
revoke execute on all functions in schema opposition_worker_http from public, anon, authenticated, service_role;
