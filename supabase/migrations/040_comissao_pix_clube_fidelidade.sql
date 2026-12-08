-- Migration 040: comissão por barbeiro, Pix, clube de assinatura e fidelidade (fork Duollab)
--
-- Comissão: percentual em employees.commission_pct. Cada venda grava uma foto
-- do percentual e do valor (transactions.commission_pct / commission_amount),
-- calculada por trigger, para valer também nas vendas feitas offline e
-- sincronizadas depois. A base é transactions.commission_base quando informada
-- (uso do clube: o valor da venda é 0, mas o barbeiro ganha sobre o preço do
-- serviço) e, se não, o valor da venda.
--
-- Pix: chave, nome e cidade do recebedor em businesses; o QR Code e o copia e
-- cola são gerados no app (lib/pix.ts, padrão BR Code do Banco Central). A
-- confirmação do recebimento é manual.
--
-- Clube: planos (subscription_plans) e assinaturas dos clientes
-- (client_subscriptions). O uso no caixa é uma venda com payment_method
-- 'subscription' e subscription_id; o saldo do período é contado a partir delas.
--
-- Fidelidade: a cada N visitas pagas, uma recompensa. As visitas são contadas
-- nas vendas do cliente desde o último resgate (loyalty_redemptions).

-- ── Comissão ──────────────────────────────────────────────────────────────────
ALTER TABLE employees ADD COLUMN IF NOT EXISTS commission_pct numeric(5,2) NOT NULL DEFAULT 0
  CHECK (commission_pct >= 0 AND commission_pct <= 100);

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS commission_base numeric(10,2);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS commission_pct numeric(5,2) NOT NULL DEFAULT 0;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS commission_amount numeric(10,2) NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.set_transaction_commission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  pct numeric(5,2);
BEGIN
  IF NEW.employee_id IS NULL THEN
    NEW.commission_pct := 0;
    NEW.commission_amount := 0;
    RETURN NEW;
  END IF;
  -- On UPDATE keep the snapshot unless the barber or the values changed.
  IF TG_OP = 'UPDATE'
     AND NEW.employee_id IS NOT DISTINCT FROM OLD.employee_id
     AND NEW.amount = OLD.amount
     AND NEW.commission_base IS NOT DISTINCT FROM OLD.commission_base THEN
    NEW.commission_pct := OLD.commission_pct;
    NEW.commission_amount := OLD.commission_amount;
    RETURN NEW;
  END IF;
  SELECT e.commission_pct INTO pct FROM employees e
   WHERE e.id = NEW.employee_id AND e.business_id = NEW.business_id;
  NEW.commission_pct := coalesce(pct, 0);
  NEW.commission_amount := round(coalesce(NEW.commission_base, NEW.amount) * coalesce(pct, 0) / 100, 2);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transaction_commission ON transactions;
CREATE TRIGGER trg_transaction_commission
  BEFORE INSERT OR UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_transaction_commission();

-- ── Formas de pagamento: pix e assinatura ─────────────────────────────────────
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_payment_method_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_payment_method_check
  CHECK (payment_method IN ('cash', 'card', 'transfer', 'online', 'pix', 'subscription'));

-- ── Pix ───────────────────────────────────────────────────────────────────────
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS pix_key text;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS pix_name text;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS pix_city text;

-- ── Clube de assinatura ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscription_plans (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id        uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name               text NOT NULL,
  price              numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  -- NULL = sem limite no mês
  uses_per_month     integer CHECK (uses_per_month IS NULL OR uses_per_month > 0),
  -- vazio = vale para todos os serviços
  service_ids        uuid[] NOT NULL DEFAULT '{}',
  description        text,
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subscription_plans_business_idx ON subscription_plans (business_id);

CREATE TABLE IF NOT EXISTS client_subscriptions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id           uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  client_id             uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  plan_id               uuid NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  status                text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'overdue', 'cancelled')),
  current_period_start  date NOT NULL DEFAULT current_date,
  -- data da próxima cobrança; o período atual vai de current_period_start até ela
  next_charge_date      date NOT NULL DEFAULT (current_date + interval '1 month')::date,
  last_charge_sent_at   timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS client_subscriptions_business_idx ON client_subscriptions (business_id);
CREATE INDEX IF NOT EXISTS client_subscriptions_client_idx ON client_subscriptions (client_id);
-- um cliente tem no máximo uma assinatura ativa ou em atraso
CREATE UNIQUE INDEX IF NOT EXISTS client_subscriptions_one_open
  ON client_subscriptions (client_id) WHERE status IN ('active', 'overdue');

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS subscription_id uuid
  REFERENCES client_subscriptions(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS transactions_subscription_idx ON transactions (subscription_id) WHERE subscription_id IS NOT NULL;

-- ── Fidelidade ────────────────────────────────────────────────────────────────
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS loyalty_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS loyalty_visits integer NOT NULL DEFAULT 10
  CHECK (loyalty_visits BETWEEN 2 AND 50);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS loyalty_reward text NOT NULL DEFAULT 'Um corte grátis';

CREATE TABLE IF NOT EXISTS loyalty_redemptions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id     uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  client_id       uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  transaction_id  uuid REFERENCES transactions(id) ON DELETE SET NULL,
  reward          text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS loyalty_redemptions_client_idx ON loyalty_redemptions (client_id, created_at DESC);

-- ── Acesso: mesma regra das outras tabelas do negócio ─────────────────────────
ALTER TABLE subscription_plans   ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_redemptions  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_access_subscription_plans ON subscription_plans;
CREATE POLICY tenant_access_subscription_plans ON subscription_plans
  FOR ALL USING (business_id IN (SELECT public.my_business_ids()))
  WITH CHECK (business_id IN (SELECT public.my_business_ids()));

DROP POLICY IF EXISTS tenant_access_client_subscriptions ON client_subscriptions;
CREATE POLICY tenant_access_client_subscriptions ON client_subscriptions
  FOR ALL USING (business_id IN (SELECT public.my_business_ids()))
  WITH CHECK (business_id IN (SELECT public.my_business_ids()));

DROP POLICY IF EXISTS tenant_access_loyalty_redemptions ON loyalty_redemptions;
CREATE POLICY tenant_access_loyalty_redemptions ON loyalty_redemptions
  FOR ALL USING (business_id IN (SELECT public.my_business_ids()))
  WITH CHECK (business_id IN (SELECT public.my_business_ids()));

GRANT SELECT, INSERT, UPDATE, DELETE ON subscription_plans, client_subscriptions, loyalty_redemptions TO authenticated;
GRANT ALL ON subscription_plans, client_subscriptions, loyalty_redemptions TO service_role;
