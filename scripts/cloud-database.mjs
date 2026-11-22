import path from 'node:path';
import {readFile} from 'node:fs/promises';

// Prisma and node-postgres use different names for a trusted server CA.
// Keep encryption and certificate/hostname verification enabled in both clients.
export async function cloudDatabaseSettings(env=process.env){
 const caPath=path.resolve(env.SUPABASE_CA_CERT||'assets/certs/supabase-prod-ca-2021.crt');
 const ca=await readFile(caPath,'utf8');
 const prismaUrl=new URL(env.DATABASE_URL);
 prismaUrl.searchParams.set('sslmode','require');
 prismaUrl.searchParams.set('sslaccept','strict');
 prismaUrl.searchParams.set('sslcert',caPath);
 const pgUrl=new URL(env.DATABASE_URL);
 for(const key of [...pgUrl.searchParams.keys()])if(key.startsWith('ssl')||key==='uselibpqcompat')pgUrl.searchParams.delete(key);
 return {prismaUrl:prismaUrl.toString(),pgOptions:{connectionString:pgUrl.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:15000}};
}
