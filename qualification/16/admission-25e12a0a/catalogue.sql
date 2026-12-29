-- Lecture du catalogue uniquement. Les fonctions métier ne sont jamais appelées.
SELECT sig, pg_catalog.to_regprocedure(sig) IS NOT NULL AS installed
FROM (VALUES
  ('public.grillad_activation_v2_ready()'),
  ('public.grillad_activation_v2_issue(uuid,uuid,uuid,text)'),
  ('public.grillad_activation_v2_exchange(text,text,text)'),
  ('public.grillad_activation_v2_reserve(text,text)'),
  ('public.grillad_activation_v2_finish(uuid)'),
  ('public.grillad_activation_v2_review(uuid)'),
  ('public.grillad_employee_delegation_authority(uuid,uuid)'),
  ('public.grillad_retention(uuid,uuid,text,jsonb)'),
  ('public.grillad_retention_card(text,jsonb,text)'),
  ('public.grillad_retention_sale(uuid,uuid,uuid,text,jsonb)'),
  ('grillad_private.check_sale_composition()'),
  ('public.grillad_market_request(text,uuid,text,uuid,jsonb)'),
  ('public.grillad_snapshot(uuid,uuid,date,date)'),
  ('public.grillad_attendance_capture(uuid,uuid,uuid,text,timestamptz,double precision,double precision,double precision,text)')
) AS signatures(sig);
