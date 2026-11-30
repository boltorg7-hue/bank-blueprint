-- Atomic guard for permanent address updates from the customer profile.
CREATE OR REPLACE FUNCTION public.customer_update_primary_address(
  _user_id uuid,
  _country text,
  _address_line1 text,
  _address_line2 text DEFAULT NULL,
  _city text DEFAULT NULL,
  _region text DEFAULT NULL,
  _postal_code text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _profile public.profiles;
  _verification public.identity_verifications;
  _address_id uuid;
BEGIN
  SELECT * INTO _profile
    FROM public.profiles
   WHERE id = _user_id
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'CUSTOMER_PROFILE_NOT_FOUND'; END IF;

  IF _profile.lifecycle_state NOT IN (
    'PROFILE_INCOMPLETE','IDENTITY_REQUIRED','ADDITIONAL_DOCUMENT_REQUIRED'
  ) THEN
    RAISE EXCEPTION 'PROFILE_ADDRESS_LOCKED';
  END IF;
  IF _profile.phone_verified_at IS NULL THEN
    RAISE EXCEPTION 'PHONE_VERIFICATION_REQUIRED';
  END IF;

  SELECT * INTO _verification
    FROM public.identity_verifications
   WHERE user_id = _user_id
   FOR UPDATE;
  IF FOUND AND _verification.status NOT IN (
    'NOT_STARTED','IN_PROGRESS','ADDITIONAL_INFORMATION_REQUIRED','REJECTED'
  ) THEN
    RAISE EXCEPTION 'PROFILE_ADDRESS_LOCKED';
  END IF;

  IF NULLIF(btrim(_country), '') IS NULL
     OR NULLIF(btrim(_address_line1), '') IS NULL
     OR NULLIF(btrim(_city), '') IS NULL THEN
    RAISE EXCEPTION 'INVALID_ADDRESS';
  END IF;

  SELECT id INTO _address_id
    FROM public.customer_addresses
   WHERE user_id = _user_id AND is_primary = true
   FOR UPDATE;

  IF _address_id IS NULL THEN
    INSERT INTO public.customer_addresses (
      user_id,country,address_line1,address_line2,city,region,postal_code,is_primary
    ) VALUES (
      _user_id,btrim(_country),btrim(_address_line1),NULLIF(btrim(_address_line2),''),
      btrim(_city),NULLIF(btrim(_region),''),NULLIF(btrim(_postal_code),''),true
    );
  ELSE
    UPDATE public.customer_addresses
       SET country=btrim(_country), address_line1=btrim(_address_line1),
           address_line2=NULLIF(btrim(_address_line2),''), city=btrim(_city),
           region=NULLIF(btrim(_region),''), postal_code=NULLIF(btrim(_postal_code),'')
     WHERE id=_address_id AND user_id=_user_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_update_primary_address(uuid,text,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.customer_update_primary_address(uuid,text,text,text,text,text,text) TO service_role;
