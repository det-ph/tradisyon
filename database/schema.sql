CREATE TABLE public.cooking_class_requests (
  request_id uuid PRIMARY KEY,
  reference text NOT NULL UNIQUE DEFAULT ('TK-' || upper(substr(gen_random_uuid()::text, 1, 8))),
  class_id text NOT NULL CHECK (class_id IN ('classics', 'sizzling', 'sweet')),
  preferred_date date NOT NULL,
  guests integer NOT NULL CHECK (guests BETWEEN 1 AND 8),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (length(email) BETWEEN 3 AND 150),
  notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 1500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cooking_class_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cooking_class_requests FROM anon, authenticated;
GRANT ALL ON public.cooking_class_requests TO service_role;

CREATE FUNCTION public.request_cooking_class(
  p_request_id uuid, p_class_id text, p_date date, p_guests integer,
  p_name text, p_email text, p_notes text
)
RETURNS TABLE(reference text, preferred_date date, guests integer)
LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$
  INSERT INTO public.cooking_class_requests AS booking
    (request_id, class_id, preferred_date, guests, name, email, notes)
  VALUES (p_request_id, p_class_id, p_date, p_guests, p_name, p_email, p_notes)
  ON CONFLICT (request_id) DO UPDATE SET request_id = excluded.request_id
  RETURNING booking.reference, booking.preferred_date, booking.guests;
$$;
REVOKE ALL ON FUNCTION public.request_cooking_class(uuid,text,date,integer,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_cooking_class(uuid,text,date,integer,text,text,text)
  TO service_role;
