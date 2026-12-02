CREATE TABLE public.class_slots (
  day date NOT NULL,
  period text NOT NULL CHECK (period IN ('am','pm')),
  is_open boolean NOT NULL DEFAULT false,
  capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 100),
  PRIMARY KEY (day,period)
);
ALTER TABLE public.cooking_class_requests
  DROP CONSTRAINT cooking_class_requests_class_id_check,
  ADD CONSTRAINT cooking_class_requests_class_id_check CHECK(class_id IN ('seasonal','classics','sizzling','sweet')),
  ADD COLUMN period text CHECK (period IN ('am','pm')),
  ADD COLUMN preference text CHECK (preference IN ('Chicken','Pork','Fish','Vegan','Vegetarian')),
  ADD COLUMN payment_method text CHECK (payment_method IN ('cash','paypal')),
  ADD COLUMN amount_php integer,
  ADD COLUMN allergies text CHECK (length(allergies)<=1000);
CREATE INDEX cooking_class_requests_day_period ON public.cooking_class_requests(preferred_date,period);
CREATE TABLE public.kitchen_admin_access (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  login_key text NOT NULL DEFAULT (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-',''))
);
CREATE TABLE public.kitchen_admin_sessions (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '8 hours')
);
ALTER TABLE public.kitchen_admin_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_slots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.kitchen_admin_access,public.kitchen_admin_sessions,public.class_slots FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.kitchen_admin_access,public.kitchen_admin_sessions,public.class_slots TO service_role;
INSERT INTO public.kitchen_admin_access DEFAULT VALUES;
CREATE VIEW public.kitchen_availability WITH (security_invoker=true) AS
SELECT s.day,s.period,s.capacity,s.is_open,
  coalesce(sum(b.guests) FILTER (WHERE b.status <> 'cancelled'),0)::integer AS booked,
  (s.day + CASE s.period WHEN 'am' THEN time '09:00' ELSE time '14:00' END)
     AT TIME ZONE 'Asia/Manila' AS starts_at
FROM public.class_slots s LEFT JOIN public.cooking_class_requests b
ON b.preferred_date=s.day AND b.period=s.period GROUP BY s.day,s.period;
REVOKE ALL ON public.kitchen_availability FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.kitchen_availability TO service_role;

CREATE FUNCTION public.book_kitchen_session(p_id uuid,p_day date,p_period text,p_guests integer,
  p_preference text,p_payment text,p_name text,p_email text,p_notes text,p_allergies text)
RETURNS TABLE(reference text,amount_php integer,payment_method text)
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE saved public.cooking_class_requests; slot public.class_slots; used integer;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text,0));
  SELECT * INTO saved FROM public.cooking_class_requests WHERE request_id=p_id;
  IF NOT FOUND THEN
    SELECT * INTO slot FROM public.class_slots WHERE day=p_day AND period=p_period FOR UPDATE;
    IF NOT FOUND OR NOT slot.is_open OR
       (p_day + CASE p_period WHEN 'am' THEN time '09:00' ELSE time '14:00' END) AT TIME ZONE 'Asia/Manila' <= now() THEN
      RAISE EXCEPTION USING ERRCODE='P0001',MESSAGE='This session is closed. Choose another session.';
    END IF;
    SELECT coalesce(sum(b.guests),0) INTO used FROM public.cooking_class_requests b
      WHERE preferred_date=p_day AND period=p_period AND status <> 'cancelled';
    IF used+p_guests>slot.capacity THEN
      RAISE EXCEPTION USING ERRCODE='P0001',MESSAGE='This session has too few places left. Choose another session.';
    END IF;
    INSERT INTO public.cooking_class_requests(request_id,class_id,preferred_date,period,guests,preference,
      payment_method,amount_php,name,email,notes,allergies)
    VALUES(p_id,'seasonal',p_day,p_period,p_guests,p_preference,p_payment,
      p_guests*CASE p_payment WHEN 'cash' THEN 1500 ELSE 1600 END,p_name,p_email,p_notes,p_allergies)
    RETURNING * INTO saved;
  END IF;
  RETURN QUERY SELECT saved.reference,saved.amount_php,saved.payment_method;
END $$;

CREATE FUNCTION public.change_kitchen_slot(p_day date,p_period text,p_open boolean,p_capacity integer)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE used integer;
BEGIN
  IF (p_day + CASE p_period WHEN 'am' THEN time '09:00' ELSE time '14:00' END) AT TIME ZONE 'Asia/Manila' <= now() THEN
    RAISE EXCEPTION USING ERRCODE='P0001',MESSAGE='This session has already started.';
  END IF;
  INSERT INTO public.class_slots(day,period,capacity,is_open) VALUES(p_day,p_period,p_capacity,p_open)
    ON CONFLICT (day,period) DO NOTHING;
  PERFORM 1 FROM public.class_slots WHERE day=p_day AND period=p_period FOR UPDATE;
  SELECT coalesce(sum(guests),0) INTO used FROM public.cooking_class_requests
    WHERE preferred_date=p_day AND period=p_period AND status <> 'cancelled';
  IF p_capacity<used THEN RAISE EXCEPTION USING ERRCODE='P0001',MESSAGE='Capacity must cover the guests already booked.'; END IF;
  UPDATE public.class_slots SET capacity=p_capacity,is_open=p_open WHERE day=p_day AND period=p_period;
END $$;

CREATE FUNCTION public.kitchen_login(p_key text) RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE session_id uuid;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.kitchen_admin_access WHERE login_key=p_key) THEN RETURN NULL; END IF;
 DELETE FROM public.kitchen_admin_sessions WHERE expires_at<=now();
 INSERT INTO public.kitchen_admin_sessions DEFAULT VALUES RETURNING token INTO session_id;
 RETURN session_id;
END $$;
REVOKE ALL ON FUNCTION public.book_kitchen_session(uuid,date,text,integer,text,text,text,text,text,text),
 public.change_kitchen_slot(date,text,boolean,integer),public.kitchen_login(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.book_kitchen_session(uuid,date,text,integer,text,text,text,text,text,text),
 public.change_kitchen_slot(date,text,boolean,integer),public.kitchen_login(text) TO service_role;
