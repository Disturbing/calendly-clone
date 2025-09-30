import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDB } from '@/lib/db';

/**
 * Check if admin exists in the database
 * Used to determine if setup is complete
 */
export async function GET() {
  try {
    const { env } = await getCloudflareContext();
    const dbClient = createDB(env.DB);
    
    const admin = await dbClient.admin.getAdmin();
    
    if (admin) {
      return NextResponse.json({
        exists: true,
        email: admin.email,
        name: admin.name,
      });
    }
    
    return NextResponse.json({
      exists: false,
    });
  } catch (error) {
    console.error('Error checking admin status:', error);
    return NextResponse.json(
      { exists: false, error: 'Failed to check admin status' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
