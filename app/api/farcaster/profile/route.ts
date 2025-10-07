import { NextRequest, NextResponse } from 'next/server';
import { dbConnect_farcaster, ensureConnectionReady } from '@/app/database/connections';
import { dbConnect } from '@/app/database/connections';
import Organization from '@/app/database/models/Organization';
import { auth } from '@clerk/nextjs/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fid = searchParams.get('fid');
    const signer_uuid = searchParams.get('signer_uuid');

    if (!fid) {
      return NextResponse.json(
        { success: false, error: 'FID parameter is required' },
        { status: 400 }
      );
    }

    // Get auth info for social collection save
    const { userId, orgId } = await auth();
    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get Neynar API key from environment variables
    const neynarApiKey = process.env.NEYNAR_API_KEY;
    
    if (!neynarApiKey) {
      console.error('NEYNAR_API_KEY environment variable is not set');
      return NextResponse.json(
        { success: false, error: 'Neynar API key not configured' },
        { status: 500 }
      );
    }

    // Call Farcaster server API
    const farcasterServerUrl = process.env.FARCASTER_SERVER_URL;
    if (!farcasterServerUrl) {
      console.error('FARCASTER_SERVER_URL environment variable is not set');
      return NextResponse.json(
        { success: false, error: 'Farcaster server URL not configured' },
        { status: 500 }
      );
    }

    const serverUrl = `${farcasterServerUrl}/api/user/info?fid=${fid}`;
    console.log('Calling Farcaster server URL:', serverUrl);

    const response = await fetch(serverUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('Farcaster server response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Farcaster server API error:', response.status, errorText);
      return NextResponse.json(
        { 
          success: false, 
          error: `Failed to fetch user info from Farcaster server: ${response.status} - ${errorText}`,
          serverUrl: serverUrl
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('Farcaster server response data:', JSON.stringify(data, null, 2));
    
    if (!data.success) {
      console.error('Farcaster server returned error:', data);
      return NextResponse.json(
        { 
          success: false, 
          error: 'User not found or server error',
          serverResponse: data
        },
        { status: 404 }
      );
    }
    
    // Save signer_uuid if provided
    if (signer_uuid) {
      try {
        await ensureConnectionReady(dbConnect_farcaster, 'Farcaster Profile API');
        
        const userCollection = dbConnect_farcaster.collection('user_details');
        
        // Update the signer_uuid for the user
        await userCollection.updateOne(
          { fid: parseInt(fid, 10) },
          { 
            $set: { 
              signer_uuid: signer_uuid,
              last_updated: new Date()
            } 
          }
        );
        
        console.log(`Successfully saved signer_uuid for user ${fid}`);
      } catch (saveError) {
        console.error('Error saving signer_uuid:', saveError);
        // Don't fail the request if saving signer_uuid fails, just log the error
      }
    }

    // Save to social collection
    try {
      // Resolve organization g_id
      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        console.error('Organization not found for orgId:', orgId);
        return NextResponse.json(
          { error: "Organization not found" },
          { status: 404 }
        );
      }

      // Ensure database connection is ready
      await ensureConnectionReady(dbConnect, 'Farcaster Social API');
      
      const collection = dbConnect.collection('socials');

      // Extract username from server response data
      const username = data.data?.users?.[0]?.username || `fid_${fid}`;
      const display_name = data.data?.users?.[0]?.display_name || username;
      const pfp_url = data.data?.users?.[0]?.pfp_url;

      console.log('Saving to social collection with data:', {
        fid: parseInt(fid, 10),
        username,
        display_name,
        pfp_url,
        signer_uuid
      });

      // Check if social record already exists for this org
      const existingSocial = await collection.findOne({ 
        orgId: organization.g_id
      });

      const socialRecord = {
        platform_id: "F001", // Farcaster platform ID
        server_id: fid, // FID as string
        server_name: username, // Username 
        platform: "farcaster",
        active: true,
      };

      if (existingSocial) {
        // Check if social_id array exists and has items
        const socialIdArray = existingSocial.social_id || [];
        
        // Check if Farcaster platform already exists in the social_id array
        const farcasterExists = socialIdArray.some((social: any) => social.platform === 'farcaster');
        
        if (farcasterExists) {
          // Update existing Farcaster record
          const result = await collection.updateOne(
            { 
              orgId: organization.g_id,
              'social_id.platform': 'farcaster'
            },
            { 
              $set: { 
                'social_id.$': socialRecord,
                '__v': 1
              }
            }
          );
          
          console.log('Farcaster social record updated successfully');
        } else {
          // Add Farcaster to existing social_id array
          const result = await collection.updateOne(
            { 
              orgId: organization.g_id
            },
            { 
              $push: { 
                social_id: socialRecord
              },
              $set: {
                __v: 1
              }
            } as any
          );
          
          console.log('Farcaster social record added to existing socials');
        }
      } else {
        // Create new social record (only if no social record exists for this org)
        const result = await collection.insertOne({
          orgId: organization.g_id,
          social_id: [socialRecord],
          '__v': 1
        });
        
        console.log('Farcaster social record created successfully');
      }
    } catch (socialError) {
      console.error('Error saving to social collection:', socialError);
      // Don't fail the request if social save fails, just log the error
    }
    
    // Return success response since the Farcaster server handles the data saving
    // Fire-and-forget: trigger casts-with-replies fetch on Farcaster server after user processing
    try {
      const triggerUrl = `${farcasterServerUrl}/api/user/casts-with-replies?author_id=${encodeURIComponent(String(fid))}&days=90`;
      // Do not await; intentionally non-blocking
      fetch(triggerUrl).catch(() => {});
    } catch (triggerErr) {
      console.error('Error triggering casts-with-replies (server):', triggerErr);
    }

    return NextResponse.json({
      success: true,
      message: 'User info processed successfully',
      fid: parseInt(fid, 10),
    });

  } catch (error) {
    console.error('Error fetching Farcaster profile:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

