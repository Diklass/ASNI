# Supabase database CA

`supabase-prod-ca-2021.crt` is the public Supabase Root 2021 CA certificate.
It contains no private key and is included so both Prisma and node-postgres can
verify the shared pooler's TLS certificate and hostname.

Official download:
https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt

The URL is published in Supabase Studio's official configuration:
https://github.com/supabase/supabase/blob/master/apps/studio/hooks/custom-content/custom-content.json

SHA-256 certificate fingerprint checked on 2026-11-22:
`80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`

The cloud launcher uses an absolute CA path for Prisma and an explicit CA for
node-postgres. Neither client disables certificate verification. An optional
`SUPABASE_CA_CERT` environment variable can select a replacement certificate file
when Supabase rotates the CA.
