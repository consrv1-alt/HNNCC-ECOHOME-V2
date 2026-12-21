BEGIN;
-- Additive cosmetic settings: never alter ballot revision, lock or resident data.
CREATE OR REPLACE FUNCTION public.hnn_theme_v263(p_actor uuid,p_revision integer,p_theme jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c jsonb; rev integer;
 keys text[]:=ARRAY['eco','spring','tet','lavender','blossom','ocean','sunlight','jade','autumn','moon','amber','winter','festive'];
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.hnn_admins WHERE user_id=p_actor AND role='super') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
 IF p_theme IS NULL OR jsonb_typeof(p_theme) IS DISTINCT FROM 'object'
 OR coalesce(p_theme->>'mode','') NOT IN ('manual','monthly','seasonal')
 OR NOT (coalesce(p_theme->>'manual','')=ANY(keys))
 OR jsonb_typeof(p_theme->'months') IS DISTINCT FROM 'array'
 OR jsonb_typeof(p_theme->'seasons') IS DISTINCT FROM 'array'
 OR jsonb_typeof(p_theme->'message') IS DISTINCT FROM 'string'
 OR length(p_theme->>'message')>180 THEN RAISE EXCEPTION 'THEME_INVALID'; END IF;
 IF jsonb_array_length(p_theme->'months')<>12 OR jsonb_array_length(p_theme->'seasons')<>4
 OR EXISTS(SELECT 1 FROM jsonb_array_elements((p_theme->'months')||(p_theme->'seasons')) AS a(v)
 WHERE jsonb_typeof(v)<>'string' OR NOT((v#>>'{}')=ANY(keys)))
 THEN RAISE EXCEPTION 'THEME_INVALID'; END IF;
 SELECT data INTO c FROM public.hnn_config WHERE id=1 FOR UPDATE;
 IF c IS NULL THEN RAISE EXCEPTION 'INVALID_CONFIG'; END IF;
 rev:=coalesce((c->>'siteThemeRevision')::integer,0);
 IF p_revision IS DISTINCT FROM rev THEN RAISE EXCEPTION 'THEME_CHANGED'; END IF;
 p_theme:=jsonb_build_object('mode',p_theme->'mode','manual',p_theme->'manual','months',p_theme->'months','seasons',p_theme->'seasons','message',p_theme->'message');
 UPDATE public.hnn_config SET data=c||jsonb_build_object('siteTheme',p_theme,'siteThemeRevision',rev+1) WHERE id=1;
 INSERT INTO public.hnn_audit(actor,action) VALUES(p_actor::text,'theme_update');
 RETURN jsonb_build_object('siteTheme',p_theme,'siteThemeRevision',rev+1);
END $$;
REVOKE ALL ON FUNCTION public.hnn_theme_v263(uuid,integer,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hnn_theme_v263(uuid,integer,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
