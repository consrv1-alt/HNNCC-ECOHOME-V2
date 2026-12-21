-- ECOHOME V2.6.2: additive migration, no ballot or resident deletion.
BEGIN;
CREATE OR REPLACE FUNCTION public.hnn_unlock_voting_v262(
 p_actor uuid, p_revision integer, p_reason text
) RETURNS jsonb
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE c jsonb;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.hnn_admins WHERE user_id=p_actor AND role='super') THEN
  RAISE EXCEPTION 'UNLOCK_FORBIDDEN';
 END IF;
 IF p_reason IS NULL OR length(btrim(p_reason))=0 OR length(p_reason)>200 THEN
  RAISE EXCEPTION 'UNLOCK_INVALID';
 END IF;
 -- Same row lock as hnn_action (vote/config) to serialize these operations.
 SELECT data INTO c FROM public.hnn_config WHERE id=1 FOR UPDATE;
 IF c IS NULL THEN RAISE EXCEPTION 'INVALID_CONFIG'; END IF;
 IF (c->>'revision')::integer IS DISTINCT FROM p_revision OR p_revision IS NULL THEN
  RAISE EXCEPTION 'STALE_CONFIG';
 END IF;
 IF (c->>'votingOpen')::boolean IS DISTINCT FROM false THEN
  RAISE EXCEPTION 'UNLOCK_OPEN';
 END IF;
 IF EXISTS (SELECT 1 FROM public.hnn_ballots) THEN
  RAISE EXCEPTION 'UNLOCK_HAS_BALLOTS';
 END IF;
 IF (c->>'locked')::boolean IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'UNLOCK_ALREADY';
 END IF;
 c := c || jsonb_build_object('locked',false,'revision',p_revision+1);
 UPDATE public.hnn_config SET data=c WHERE id=1;
 INSERT INTO public.hnn_audit(actor,action)
 VALUES(p_actor::text,'unlock_voting_preparation: '||btrim(p_reason));
 RETURN jsonb_build_object('locked',false,'revision',c->'revision');
END;
$$;
REVOKE ALL ON FUNCTION public.hnn_unlock_voting_v262(uuid,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hnn_unlock_voting_v262(uuid,integer,text) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
