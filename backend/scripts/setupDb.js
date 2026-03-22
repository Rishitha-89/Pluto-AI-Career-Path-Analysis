require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

async function setupDatabase() {
    try {
        console.log('Checking and setting up database tables...\n');

        // Check current job_alerts columns
        const colResult = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'job_alerts'
        `);
        
        console.log('Current job_alerts columns:');
        colResult.rows.forEach(row => console.log(`  - ${row.column_name}: ${row.data_type}`));

        // Add missing columns to job_alerts
        console.log('\nAdding missing columns...');
        
        const alterQueries = [
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS name VARCHAR(255)',
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS role_query VARCHAR(255)',
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS filters JSONB DEFAULT \'{}\'',
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS frequency VARCHAR(50) DEFAULT \'daily\'',
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE',
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()',
            'ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMP'
        ];

        for (const q of alterQueries) {
            try {
                await pool.query(q);
                console.log('  ✅', q.split('ADD COLUMN IF NOT EXISTS')[1]?.trim() || q);
            } catch (e) {
                console.log('  ⚠️ Skipped:', e.message);
            }
        }

        // Check saved_jobs table
        const savedJobsCols = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'saved_jobs'
        `);
        
        console.log('\nCurrent saved_jobs columns:');
        savedJobsCols.rows.forEach(row => console.log(`  - ${row.column_name}: ${row.data_type}`));

        // Add missing columns to saved_jobs
        const savedJobsQueries = [
            'ALTER TABLE saved_jobs ADD COLUMN IF NOT EXISTS notes TEXT',
            'ALTER TABLE saved_jobs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()'
        ];

        for (const q of savedJobsQueries) {
            try {
                await pool.query(q);
                console.log('  ✅', q.split('ADD COLUMN IF NOT EXISTS')[1]?.trim() || q);
            } catch (e) {
                console.log('  ⚠️ Skipped:', e.message);
            }
        }

        // Check job_listings table
        const jobListingsCols = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'job_listings'
        `);
        
        console.log('\nCurrent job_listings columns:');
        console.log('  Total:', jobListingsCols.rows.length, 'columns');

        // Final verification
        console.log('\n--- Final job_alerts structure ---');
        const finalCols = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'job_alerts'
            ORDER BY ordinal_position
        `);
        finalCols.rows.forEach(row => console.log(`  - ${row.column_name}: ${row.data_type}`));

        console.log('\n✅ Database setup complete!');
        
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await pool.end();
        process.exit(0);
    }
}

setupDatabase();
