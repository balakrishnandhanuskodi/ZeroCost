-- Create income table for tracking money received and its source
CREATE TABLE IF NOT EXISTS income (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  source VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL NOT NULL CHECK (amount > 0),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_income_user_id ON income(user_id);
CREATE INDEX IF NOT EXISTS idx_income_user_date ON income(user_id, date);

ALTER TABLE income ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own income"
  ON income FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own income"
  ON income FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own income"
  ON income FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own income"
  ON income FOR DELETE
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION update_income_updated_at()
RETURNS TRIGGER AS $update_income_updated_at$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$update_income_updated_at$ LANGUAGE plpgsql;

CREATE TRIGGER income_updated_at_trigger
BEFORE UPDATE ON income
FOR EACH ROW
EXECUTE FUNCTION update_income_updated_at();
