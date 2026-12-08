

-- =====================================================
-- STUDENT REGISTRATION PAYMENT SYSTEM
-- Registration fee: 300 ETB
-- Bank transfer with manual admin verification
-- =====================================================

-- 1. Create bank accounts table
CREATE TABLE IF NOT EXISTS public.bank_payment_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Add CBE account
INSERT INTO public.bank_payment_accounts
    (bank_name, account_name, account_number, is_active)
SELECT
    'Commercial Bank of Ethiopia',
    'Admin',
    '1000640894214',
    TRUE
WHERE NOT EXISTS (
    SELECT 1
    FROM public.bank_payment_accounts
    WHERE bank_name = 'Commercial Bank of Ethiopia'
      AND account_number = '1000640894214'
);

-- 3. Create student payments table
CREATE TABLE IF NOT EXISTS public.registration_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    amount NUMERIC(10,2) NOT NULL DEFAULT 300
        CHECK (amount = 300),

    currency TEXT NOT NULL DEFAULT 'ETB'
        CHECK (currency = 'ETB'),

    bank_account_id UUID NOT NULL
        REFERENCES public.bank_payment_accounts(id),

    transaction_reference TEXT NOT NULL,

    receipt_path TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'paid', 'rejected')),

    created_at TIMESTAMPTZ DEFAULT NOW(),

    verified_at TIMESTAMPTZ,

    verified_by UUID REFERENCES auth.users(id)
);

-- 4. Prevent duplicate transaction references
CREATE UNIQUE INDEX IF NOT EXISTS
registration_payment_reference_unique
ON public.registration_payments
(bank_account_id, transaction_reference);

-- 5. Enable Row Level Security
ALTER TABLE public.bank_payment_accounts
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.registration_payments
ENABLE ROW LEVEL SECURITY;

-- 6. Remove old policies before creating them
DROP POLICY IF EXISTS "Students view active bank accounts"
ON public.bank_payment_accounts;

DROP POLICY IF EXISTS "Admins manage bank accounts"
ON public.bank_payment_accounts;

DROP POLICY IF EXISTS "Students submit own payments"
ON public.registration_payments;

DROP POLICY IF EXISTS "Students and admins view payments"
ON public.registration_payments;

DROP POLICY IF EXISTS "Admins update payments"
ON public.registration_payments;

-- 7. Students can see active bank accounts
CREATE POLICY "Students view active bank accounts"
ON public.bank_payment_accounts
FOR SELECT
TO authenticated
USING (is_active = TRUE);

-- 8. Only admins can manage bank accounts
CREATE POLICY "Admins manage bank accounts"
ON public.bank_payment_accounts
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
    )
);

-- 9. Students can submit their own pending payments
CREATE POLICY "Students submit own payments"
ON public.registration_payments
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND status = 'pending'
);

-- 10. Students see their own payments.
-- Admins can see all payments.
CREATE POLICY "Students and admins view payments"
ON public.registration_payments
FOR SELECT
TO authenticated
USING (
    user_id = auth.uid()
    OR EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
    )
);

-- 11. Only admins can approve or reject payments
CREATE POLICY "Admins update payments"
ON public.registration_payments
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
    )
);

-- 12. Indexes for faster searches
CREATE INDEX IF NOT EXISTS registration_payments_user_idx
ON public.registration_payments(user_id);

CREATE INDEX IF NOT EXISTS registration_payments_status_idx
ON public.registration_payments(status);

-- =====================================================
-- END OF REGISTRATION PAYMENT SQL
-- =====================================================
