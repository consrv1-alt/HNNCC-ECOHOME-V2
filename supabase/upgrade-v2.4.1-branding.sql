BEGIN;
-- The existing config JSON stores public brand URLs; this does not change ballot revision.
CREATE OR REPLACE FUNCTION public.hnn_brand_v241(
 p_action text,p_role text,p_actor text,p_data jsonb
) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c jsonb; old_brand jsonb; new_brand jsonb;
BEGIN
 IF p_action='get' THEN
  SELECT data INTO c FROM public.hnn_config WHERE id=1;
  RETURN jsonb_build_object('siteBrand',coalesce(c->'siteBrand','{}'::jsonb));
 END IF;
 IF p_action IS DISTINCT FROM 'update' OR p_role IS DISTINCT FROM 'super' THEN
  RAISE EXCEPTION 'FORBIDDEN';
 END IF;
 SELECT data INTO c FROM public.hnn_config WHERE id=1 FOR UPDATE;
 IF c IS NULL THEN RAISE EXCEPTION 'INVALID_CONFIG'; END IF;
 old_brand:=jsonb_build_object('logo',coalesce(c->'siteBrand'->>'logo',''),'icon',coalesce(c->'siteBrand'->>'icon',''));
 IF p_data->'expected' IS DISTINCT FROM old_brand THEN RAISE EXCEPTION 'BRAND_CHANGED'; END IF;
 IF jsonb_typeof(p_data->'brand'->'logo') IS DISTINCT FROM 'string' OR
    jsonb_typeof(p_data->'brand'->'icon') IS DISTINCT FROM 'string' OR
    length(p_data->'brand'->>'logo')>2000 OR length(p_data->'brand'->>'icon')>2000 THEN
  RAISE EXCEPTION 'INVALID_CONFIG';
 END IF;
 new_brand:=jsonb_build_object('logo',p_data->'brand'->>'logo','icon',p_data->'brand'->>'icon');
 UPDATE public.hnn_config SET data=c||jsonb_build_object('siteBrand',new_brand) WHERE id=1;
 INSERT INTO public.hnn_audit(actor,action) VALUES(p_actor,'brand_update');
 RETURN jsonb_build_object('siteBrand',new_brand);
END $$;
REVOKE ALL ON FUNCTION public.hnn_brand_v241(text,text,text,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hnn_brand_v241(text,text,text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
