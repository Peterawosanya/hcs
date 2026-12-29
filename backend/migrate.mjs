import {migrate,postgres} from './db.mjs';
const db=postgres(process.env.MIGRATION_DATABASE_URL||process.env.POSTGRES_URL_NON_POOLING||process.env.DATABASE_URL||process.env.POSTGRES_URL,process.env.PG_CA);
try{await migrate(db);console.log('Schema applied')}finally{await db.close()}