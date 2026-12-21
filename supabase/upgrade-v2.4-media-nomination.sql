BEGIN;
-- Only published conference material and approved-to-publish portraits.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('hnn-public-media','hnn-public-media',true,3145728,
        ARRAY['application/pdf','image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO NOTHING;
-- Deny direct browser uploads, edits, listing and deletion for this specific bucket.
-- Restrictive policies also protect against overly broad existing permissive policies.
DROP POLICY IF EXISTS hnn_media_browser_guard ON storage.objects;
CREATE POLICY hnn_media_browser_guard ON storage.objects AS RESTRICTIVE
FOR ALL TO anon, authenticated
USING (bucket_id <> 'hnn-public-media') WITH CHECK (bucket_id <> 'hnn-public-media');

CREATE TABLE IF NOT EXISTS public.hnn_nominations (
  term text NOT NULL,
  member_id text NOT NULL,
  room text NOT NULL REFERENCES public.hnn_residents(room),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(term,member_id,room)
);
ALTER TABLE public.hnn_nominations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hnn_nominations FROM public,anon,authenticated;
GRANT ALL ON public.hnn_nominations TO service_role;

-- Keep the existing configuration/ballot rules. Check the new year using the same lock.
CREATE OR REPLACE FUNCTION public.hnn_config_v24(p_role text,p_actor text,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c jsonb; old_year integer;
BEGIN
 IF p_role NOT IN ('super','bqt') OR p_role IS NULL THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
 SELECT data INTO c FROM hnn_config WHERE id=1 FOR UPDATE;
 IF c IS NULL THEN RAISE EXCEPTION 'INVALID_CONFIG'; END IF;
 old_year:=coalesce((c->>'meetingYear')::integer,(substring(c->>'meetingTitle' from '20[0-9]{2}'))::integer,2026);
 IF coalesce((c->>'locked')::boolean,false) AND
    (p_data->>'meetingYear')::integer IS DISTINCT FROM old_year THEN
  RAISE EXCEPTION 'QUESTIONS_LOCKED';
 END IF;
 RETURN public.hnn_action('config',p_role,p_actor,'','',p_data);
END $$;
REVOKE ALL ON FUNCTION public.hnn_config_v24(text,text,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hnn_config_v24(text,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.hnn_nomination(p_action text,p_role text,p_actor text,p_room text,p_hash text,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c jsonb; m jsonb; t text; mid text; n integer; r text;
BEGIN
 SELECT data INTO c FROM hnn_config WHERE id=1 FOR UPDATE;
 IF c IS NULL THEN RAISE EXCEPTION 'INVALID_CONFIG'; END IF;
 t:=coalesce(c->>'candidateTerm','2027 - 2030');
 mid:=p_data->>'id';
 IF p_action='backup' THEN
   IF p_role IS DISTINCT FROM 'super' THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
   RETURN coalesce((SELECT jsonb_agg(to_jsonb(n)) FROM hnn_nominations n),'[]'::jsonb);
 END IF;
 IF p_action='summary' THEN
   IF p_role NOT IN ('super','bqt') OR p_role IS NULL THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
   RETURN jsonb_build_object('term',t,'counts',coalesce((SELECT jsonb_object_agg(member_id,num) FROM
      (SELECT member_id,count(*) AS num FROM hnn_nominations WHERE term=t GROUP BY member_id) s),'{}'::jsonb));
 END IF;
 IF p_action='publish_candidate' THEN
   IF p_role NOT IN ('super','bqt') OR p_role IS NULL THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
   SELECT value INTO m FROM jsonb_array_elements(coalesce(c->'incumbentBQT','[]'::jsonb)) WHERE value->>'id'=mid;
   IF m IS NULL THEN RAISE EXCEPTION 'INVALID_CANDIDATE'; END IF;
   SELECT room INTO r FROM hnn_nominations WHERE term=t AND member_id=mid ORDER BY created_at LIMIT 1;
   IF r IS NULL THEN RAISE EXCEPTION 'NO_NOMINATIONS'; END IF;
   IF EXISTS(SELECT 1 FROM hnn_candidates WHERE data->>'sourceIncumbentId'=mid AND data->>'nominationTerm'=t) THEN
      RETURN jsonb_build_object('already',true);
   END IF;
   INSERT INTO hnn_candidates(room,data) VALUES(r,jsonb_build_object(
     'type','TV BQT Cũ Tái Đề Cử','name',m->>'name','room',coalesce(m->>'room',''),
     'phone','','role',m->>'position','bio',coalesce(m->>'bio',''),
     'avatar',coalesce(m->>'avatar',''),'sourceIncumbentId',mid,'nominationTerm',t,
     'status','pending','createdAt',now(),'updatedAt',now()));
   INSERT INTO hnn_audit(actor,action) VALUES(p_actor,'nomination_candidate');
   RETURN jsonb_build_object('already',false);
 END IF;
 IF p_role IS DISTINCT FROM 'resident' OR NOT EXISTS(
   SELECT 1 FROM hnn_residents WHERE room=p_room AND active AND code_hash=p_hash
 ) THEN RAISE EXCEPTION 'NOT_VERIFIED'; END IF;
 IF p_action='state' THEN
   RETURN jsonb_build_object('term',t,'ids',coalesce((SELECT jsonb_agg(member_id) FROM hnn_nominations WHERE term=t AND room=p_room),'[]'::jsonb));
 END IF;
 IF p_action IS DISTINCT FROM 'submit' THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
 IF p_data->>'term' IS DISTINCT FROM t THEN RAISE EXCEPTION 'NOMINATION_CHANGED'; END IF;
 SELECT value INTO m FROM jsonb_array_elements(coalesce(c->'incumbentBQT','[]'::jsonb)) WHERE value->>'id'=mid;
 IF m IS NULL OR coalesce((m->>'nominationOpen')::boolean,false)=false OR
    coalesce((c->'navConfig'->>'showCandidates')::boolean,true)=false THEN
   RAISE EXCEPTION 'NOMINATION_CLOSED';
 END IF;
 INSERT INTO hnn_nominations(term,member_id,room) VALUES(t,mid,p_room) ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS n = ROW_COUNT;
 RETURN jsonb_build_object('duplicate',n=0,'term',t);
END $$;
REVOKE ALL ON FUNCTION public.hnn_nomination(text,text,text,text,text,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hnn_nomination(text,text,text,text,text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
