import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { licenseKey, deviceFingerprint, appName } = await req.json();

    if (!licenseKey || !deviceFingerprint || !appName) {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: 'Missing required parameters: licenseKey, deviceFingerprint, appName' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log(`License verification request for: ${licenseKey}, app: ${appName}`);

    // Get license with application info
    const { data: license, error: licenseError } = await supabase
      .from('licenses')
      .select(`
        *,
        applications!inner(name, version)
      `)
      .eq('license_key', licenseKey)
      .eq('applications.name', appName)
      .single();

    if (licenseError || !license) {
      console.log('License not found:', licenseError);
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: 'License not found or invalid for this application' 
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Check if license is active
    if (!license.is_active) {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: 'License is deactivated' 
        }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Check if license has expired
    if (license.expires_at && new Date(license.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: 'License has expired' 
        }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Check existing activations for this device
    const { data: existingActivation } = await supabase
      .from('license_activations')
      .select('*')
      .eq('license_id', license.id)
      .eq('device_fingerprint', deviceFingerprint)
      .eq('is_active', true)
      .single();

    if (existingActivation) {
      // Update last seen timestamp
      await supabase
        .from('license_activations')
        .update({ last_seen: new Date().toISOString() })
        .eq('id', existingActivation.id);

      console.log('Existing activation verified');
    } else {
      // Check activation limits
      const { count: activeActivations } = await supabase
        .from('license_activations')
        .select('*', { count: 'exact', head: true })
        .eq('license_id', license.id)
        .eq('is_active', true);

      if (license.max_activations && activeActivations >= license.max_activations) {
        return new Response(
          JSON.stringify({ 
            valid: false, 
            error: 'Maximum number of activations reached' 
          }),
          { 
            status: 403, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      // Create new activation
      const { error: activationError } = await supabase
        .from('license_activations')
        .insert({
          license_id: license.id,
          device_fingerprint: deviceFingerprint,
          activated_at: new Date().toISOString(),
          last_seen: new Date().toISOString()
        });

      if (activationError) {
        console.error('Failed to create activation:', activationError);
        return new Response(
          JSON.stringify({ 
            valid: false, 
            error: 'Failed to activate license' 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      // Update current activations count
      await supabase
        .from('licenses')
        .update({ 
          current_activations: (activeActivations || 0) + 1 
        })
        .eq('id', license.id);

      console.log('New activation created');
    }

    // Get latest release for this application
    const { data: latestRelease } = await supabase
      .from('releases')
      .select('version, download_url, changelog')
      .eq('application_id', license.application_id)
      .eq('is_stable', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    return new Response(
      JSON.stringify({
        valid: true,
        license: {
          customer_name: license.customer_name,
          expires_at: license.expires_at,
          max_activations: license.max_activations,
          current_activations: license.current_activations + (existingActivation ? 0 : 1)
        },
        application: {
          name: license.applications.name,
          current_version: license.applications.version
        },
        latest_release: latestRelease || null
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error verifying license:', error);
    return new Response(
      JSON.stringify({ 
        valid: false, 
        error: 'Internal server error' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});