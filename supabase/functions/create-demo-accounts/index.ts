import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type DemoRole = 'admin' | 'donor' | 'association';

interface DemoAccount {
  role: DemoRole;
  name: string;
  email: string;
  password: string;
}

function respond(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond({ error: 'Method not allowed.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? request.headers.get('apikey');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const authorization = request.headers.get('Authorization');
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !authorization) {
    return respond({ error: 'Supabase function configuration or authorization is missing.' }, 500);
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) return respond({ error: 'Please sign in again.' }, 401);

  const { data: callerProfile, error: profileError } = await callerClient
    .from('profiles')
    .select('role,active')
    .eq('id', callerData.user.id)
    .maybeSingle();
  if (profileError) return respond({ error: `Could not verify admin account: ${profileError.message}` }, 403);
  if (!callerProfile || callerProfile.role !== 'admin' || callerProfile.active !== true) {
    return respond({ error: 'Only an active admin can create demo accounts.' }, 403);
  }

  let accounts: DemoAccount[];
  try {
    const body = await request.json();
    accounts = body.accounts;
  } catch {
    return respond({ error: 'Invalid request body.' }, 400);
  }

  const requiredRoles: DemoRole[] = ['admin', 'donor', 'association'];
  if (
    !Array.isArray(accounts) ||
    accounts.length !== requiredRoles.length ||
    !requiredRoles.every((role) => accounts.filter((account) => account?.role === role).length === 1)
  ) {
    return respond({ error: 'Provide exactly one admin, donor, and association account.' }, 400);
  }

  for (const account of accounts) {
    if (
      typeof account.name !== 'string' ||
      account.name.trim().length < 2 ||
      typeof account.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email) ||
      typeof account.password !== 'string' ||
      account.password.length < 8
    ) {
      return respond({ error: 'Enter a valid name, email, and password of at least 8 characters for each account.' }, 400);
    }
  }

  const emails = accounts.map((account) => account.email.trim().toLowerCase());
  if (new Set(emails).size !== emails.length) return respond({ error: 'Each demo account needs a different email.' }, 400);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: existingProfiles, error: existingProfilesError } = await adminClient
    .from('profiles')
    .select('email')
    .in('email', emails);
  if (existingProfilesError) {
    return respond({ error: `Could not check existing profiles: ${existingProfilesError.message}` }, 500);
  }
  if (existingProfiles.length > 0) {
    return respond(
      { error: `An account already uses ${existingProfiles.map((profile) => profile.email).join(', ')}. Choose different emails.` },
      409,
    );
  }

  const created: { id: string; role: DemoRole; email: string }[] = [];

  for (const [index, account] of accounts.entries()) {
    const email = emails[index];
    const { data, error } = await adminClient.auth.admin.createUser({
      email,
      password: account.password,
      email_confirm: true,
      user_metadata: {
        role: account.role,
        name: account.name.trim(),
        phone: '',
        address: '',
        city: '',
        business_type: account.role === 'admin' ? 'Administration' : account.role === 'donor' ? 'Commerce de démonstration' : 'Association de démonstration',
      },
    });

    if (error || !data.user) {
      return respond(
        {
          error: `Could not create ${account.role} account (${email}): ${error?.message ?? 'unknown error'}`,
          created,
        },
        400,
      );
    }

    const { data: profile, error: roleError } = await adminClient
      .from('profiles')
      .update({ role: account.role, active: true })
      .eq('id', data.user.id)
      .select('id')
      .maybeSingle();
    if (roleError || !profile) {
      return respond(
        {
          error: `Auth account ${email} was created, but its profile role could not be set: ${roleError?.message ?? 'profile row not found'}`,
          created: [...created, { id: data.user.id, role: account.role, email }],
        },
        500,
      );
    }

    created.push({ id: data.user.id, role: account.role, email });
  }

  return respond({ accounts: created });
});
