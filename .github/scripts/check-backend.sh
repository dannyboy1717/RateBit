#!/usr/bin/env bash
# Checks that the Supabase project the app points at is answering. App Review
# signs in with the demo account, so a paused project means a rejection.
#
# Run from GameShowcase/. Fails when SUBMITTING=true, otherwise only warns, so
# a TestFlight upload is still possible while the backend is down.
set -euo pipefail

config=app/lib/supabase.ts
url=$(sed -nE 's/^const supabaseUrl = "([^"]+)";$/\1/p' "$config")
key=$(sed -nE 's/^const supabaseAnonKey = "([^"]+)";$/\1/p' "$config")

if [ -z "$url" ] || [ -z "$key" ]; then
  echo "::error::Couldn't read the Supabase URL and key from $config."
  exit 1
fi

if curl --fail --silent --show-error --output /dev/null \
  --retry 3 --retry-all-errors --max-time 20 \
  --header "apikey: $key" "$url/auth/v1/health"; then
  echo "Supabase is up."
elif [ "${SUBMITTING:-false}" = "true" ]; then
  echo "::error::Supabase isn't responding at $url, so App Review couldn't sign in. Check whether the project is paused."
  exit 1
else
  echo "::warning::Supabase isn't responding at $url. Uploading anyway, but nobody can sign in to this build until it's back."
fi
