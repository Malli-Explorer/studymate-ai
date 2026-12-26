import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://nodtpenaxyttvcogihuw.supabase.co'
const supabaseKey = 'sb_publishable_jhY1S4vcQV8Jq9JzoIAnwg_bp4qAvuD'

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
)
