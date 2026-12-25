-- Lets public/leads-export.php download all leads, but only with the secret download key.
-- Replace PASTE_SHA256_OF_KEY with the SHA-256 of a long random key, then run in the Supabase SQL Editor.
-- To change the key (for example after a leak), run it again with a new hash: the old link stops working at once.
-- Never commit the real key: this repository is public.
create or replace function public.export_leads(key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if encode(sha256(convert_to(key, 'UTF8')), 'hex') is distinct from 'PASTE_SHA256_OF_KEY' then
    raise exception 'wrong key' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(to_jsonb(l) - 'ref' order by l.id desc) from public.leads l), '[]'::jsonb);
end $$;

revoke execute on function public.export_leads(text) from public, anon, authenticated;
grant execute on function public.export_leads(text) to anon;

notify pgrst, 'reload schema';
