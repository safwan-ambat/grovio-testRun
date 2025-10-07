import { NextRequest, NextResponse } from 'next/server';
import { dbConnect_farcaster, ensureConnectionReady } from '@/app/database/connections';

export async function POST(request: NextRequest) {
  try {
    const { fid } = await request.json();

    if (!fid || typeof fid !== 'number') {
      return NextResponse.json(
        { success: false, error: 'Invalid or missing fid' },
        { status: 400 }
      );
    }

    await ensureConnectionReady(dbConnect_farcaster, 'Farcaster Disable API');

    const collection = dbConnect_farcaster.collection('user_details');

    const result = await collection.updateOne(
      { fid },
      {
        $set: {
          user_refresh_rate_in_mins: -1,
          cast_refresh_rate_in_mins: -1,
          last_updated: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, fid, modifiedCount: result.modifiedCount });
  } catch (error) {
    console.error('Error disabling Farcaster user:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
