-- Harden account hold idempotency: a replay must match the original intent.
CREATE OR REPLACE FUNCTION public.create_account_hold(
  _account_id uuid,
  _amount_minor bigint,
  _reason_type text,
  _source_reference text,
  _idempotency_key text,
  _expires_at timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _existing public.account_holds;
  _currency text;
  _available bigint;
  _hold_id uuid;
BEGIN
  IF _amount_minor IS NULL OR _amount_minor <= 0 THEN
    RAISE EXCEPTION 'hold amount must be positive';
  END IF;
  IF _idempotency_key IS NULL OR length(trim(_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'invalid idempotency key';
  END IF;

  SELECT * INTO _existing
    FROM public.account_holds
   WHERE idempotency_key = _idempotency_key;

  IF _existing.id IS NOT NULL THEN
    SELECT currency INTO _currency
      FROM public.bank_accounts WHERE id = _account_id;
    IF _existing.account_id IS DISTINCT FROM _account_id
       OR _existing.amount_minor IS DISTINCT FROM _amount_minor
       OR _existing.currency IS DISTINCT FROM _currency
       OR _existing.reason_type IS DISTINCT FROM _reason_type
       OR _existing.source_reference IS DISTINCT FROM _source_reference
       OR _existing.expires_at IS DISTINCT FROM _expires_at THEN
      RAISE EXCEPTION 'IDEMPOTENCY_KEY_REUSED';
    END IF;
    RETURN _existing.id;
  END IF;

  SELECT currency INTO _currency
    FROM public.bank_accounts WHERE id = _account_id FOR UPDATE;
  IF _currency IS NULL THEN
    RAISE EXCEPTION 'unknown bank account';
  END IF;

  SELECT available_balance_minor INTO _available
    FROM public.account_balances WHERE account_id = _account_id FOR UPDATE;
  IF COALESCE(_available, 0) < _amount_minor THEN
    RAISE EXCEPTION 'insufficient available balance';
  END IF;

  INSERT INTO public.account_holds
    (account_id, amount_minor, currency, reason_type, source_reference, idempotency_key, expires_at)
  VALUES
    (_account_id, _amount_minor, _currency, _reason_type, _source_reference, _idempotency_key, _expires_at)
  RETURNING id INTO _hold_id;

  PERFORM public.recalculate_account_balance(_account_id);
  RETURN _hold_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_account_hold(uuid, bigint, text, text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_account_hold(uuid, bigint, text, text, text, timestamptz) TO service_role;
