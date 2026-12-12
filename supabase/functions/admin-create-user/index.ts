import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface CreateUserBody {
  email?: unknown;
  username?: unknown;
  password?: unknown;
  full_name?: unknown;
  role?: unknown;
  company_name?: unknown;
}

interface ProfileUpsertPayload {
  id: string;
  email: string;
  full_name: string;
  role: string;
  company_id: string | null;
  active: boolean;
  username?: string;
}

const allowedOrigins = (Deno.env.get('APP_ORIGIN') ?? '')
  .split(',')
  .map((o: string) => o.trim())
  .filter(Boolean);

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowOrigin =
    allowedOrigins.length === 0
      ? '*'
      : allowedOrigins.includes(origin)
        ? origin
        : allowedOrigins[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  const requestOrigin = req.headers.get('Origin');
  if (allowedOrigins.length > 0 && requestOrigin && !allowedOrigins.includes(requestOrigin)) {
    return json({ error: `Origin not allowed: ${requestOrigin}` }, 403);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Authentication required.' }, 401);
    }

    const url = Deno.env.get('SUPABASE_URL');
    const anon = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !anon || !serviceKey) {
      return json({ error: 'Missing Supabase environment variables in Edge Function.' }, 500);
    }

    const callerClient = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.slice('Bearer '.length);
    const { data: callerData, error: callerError } = await callerClient.auth.getUser(token);
    if (callerError || !callerData.user) {
      return json({ error: 'Invalid session.' }, 401);
    }

    const adminClient = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: callerProfile, error: profileError } = await adminClient
      .from('profiles')
      .select('role,active')
      .eq('id', callerData.user.id)
      .single();

    if (profileError || callerProfile?.role !== 'admin' || callerProfile?.active !== true) {
      return json({ error: 'Only an active HST administrator can create accounts.' }, 403);
    }

    let body: CreateUserBody;
    try {
      body = (await req.json()) as CreateUserBody;
    } catch {
      return json({ error: 'Invalid JSON request body.' }, 400);
    }

    const email = String(body.email ?? '').trim().toLowerCase();
    const username = String(body.username ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const fullName = String(body.full_name ?? '').trim();
    const role = String(body.role ?? '').trim().toLowerCase();
    const companyName = String(body.company_name ?? '').trim();

    if (!email || !fullName || password.length < 10 || !['customer', 'company'].includes(role)) {
      return json(
        {
          error:
            'Provide a valid email, full name, customer/company role, and password of at least 10 characters.',
        },
        400
      );
    }

    let companyId: string | null = null;
    if (role === 'company') {
      if (!companyName) {
        return json({ error: 'Company name is required for company accounts.' }, 400);
      }
      const { data: company, error: companyError } = await adminClient
        .from('companies')
        .insert({ name: companyName })
        .select('id')
        .single();
      if (companyError) return json({ error: companyError.message }, 400);
      companyId = company.id;
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role,
        ...(username ? { username } : {}),
        ...(companyId ? { company_id: companyId } : {}),
      },
    });

    if (createError || !created.user) {
      if (companyId) await adminClient.from('companies').delete().eq('id', companyId);
      return json({ error: createError?.message ?? 'Account creation failed.' }, 400);
    }

    const profilePayload: ProfileUpsertPayload = {
      id: created.user.id,
      email,
      full_name: fullName,
      role,
      company_id: companyId,
      active: true,
    };
    if (username) {
      profilePayload.username = username;
    }

    const { error: updateError } = await adminClient
      .from('profiles')
      .upsert(profilePayload, { onConflict: 'id' });

    if (updateError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      if (companyId) await adminClient.from('companies').delete().eq('id', companyId);
      return json({ error: updateError.message }, 500);
    }

    return json(
      {
        id: created.user.id,
        email,
        username: username || null,
        role,
        message: 'Account created.',
      },
      200
    );
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : 'Unexpected server error.' },
      500
    );
  }
});