import dbConnect from "@/app/database";
import TwitterAuthData from "@/app/database/models/TwitterAuthData";
import Organization from "@/app/database/models/Organization";

export interface TwitterAuthDataInterface {
  userId: string;
  orgId: string;
  organizationGId: string;
  accessToken: string;
  tokenType?: string;
  refreshToken?: string;
  expiresIn?: number;
  scope?: string;
  twitterUserId: string;
  username: string;
  name: string;
  followersCount?: number;
  followingCount?: number;
  tweetCount?: number;
  botApiResponse?: any;
  authorId?: string;
  authorizationCode?: string;
  state?: string;
  stateData?: any;
  isActive?: boolean;
  lastTokenRefresh?: Date;
  rawTokenResponse?: any;
  rawUserResponse?: any;
}

export class TwitterAuthDataService {
  /**
   * Get Twitter auth data for a specific user and organization
   */
  static async getTwitterAuthData(
    userId: string,
    orgId: string,
    twitterUserId?: string
  ): Promise<any | null> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        throw new Error("Organization not found");
      }

      const query: any = {
        userId,
        orgId,
        organizationGId: organization.g_id,
        isActive: true,
      };

      if (twitterUserId) {
        query.twitterUserId = twitterUserId;
      }

      return await TwitterAuthData.findOne(query).select({
        accessToken: 0, // Don't return sensitive token data by default
        refreshToken: 0,
        rawTokenResponse: 0,
      });
    } catch (error) {
      console.error("Error getting Twitter auth data:", error);
      return null;
    }
  }

  /**
   * Get Twitter auth data with tokens (for API calls)
   */
  static async getTwitterAuthDataWithTokens(
    userId: string,
    orgId: string,
    twitterUserId?: string
  ): Promise<any | null> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        throw new Error("Organization not found");
      }

      const query: any = {
        userId,
        orgId,
        organizationGId: organization.g_id,
        isActive: true,
      };

      if (twitterUserId) {
        query.twitterUserId = twitterUserId;
      }

      return await TwitterAuthData.findOne(query);
    } catch (error) {
      console.error("Error getting Twitter auth data with tokens:", error);
      return null;
    }
  }

  /**
   * Get all Twitter connections for an organization
   */
  static async getOrganizationTwitterConnections(
    orgId: string
  ): Promise<any[]> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return [];
      }

      return await TwitterAuthData.find({
        orgId,
        organizationGId: organization.g_id,
        isActive: true,
      }).select({
        accessToken: 0,
        refreshToken: 0,
        rawTokenResponse: 0,
      });
    } catch (error) {
      console.error("Error getting organization Twitter connections:", error);
      return [];
    }
  }

  /**
   * Update Twitter auth data
   */
  static async updateTwitterAuthData(
    userId: string,
    orgId: string,
    twitterUserId: string,
    updateData: Partial<TwitterAuthDataInterface>
  ): Promise<boolean> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return false;
      }

      const result = await TwitterAuthData.findOneAndUpdate(
        {
          userId,
          orgId,
          organizationGId: organization.g_id,
          twitterUserId,
        },
        {
          ...updateData,
          updated_at: new Date(),
        },
        { new: true }
      );

      return !!result;
    } catch (error) {
      console.error("Error updating Twitter auth data:", error);
      return false;
    }
  }

  /**
   * Deactivate Twitter connection
   */
  static async deactivateTwitterConnection(
    userId: string,
    orgId: string,
    twitterUserId: string
  ): Promise<boolean> {
    return this.updateTwitterAuthData(userId, orgId, twitterUserId, {
      isActive: false,
    });
  }

  /**
   * Remove Twitter auth data completely
   */
  static async removeTwitterAuthData(
    userId: string,
    orgId: string,
    twitterUserId?: string
  ): Promise<boolean> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        console.error("Organization not found for orgId:", orgId);
        return false;
      }

      const query: any = {
        userId,
        orgId,
        organizationGId: organization.g_id,
      };

      if (twitterUserId) {
        query.twitterUserId = twitterUserId;
      }

      const result = await TwitterAuthData.deleteMany(query);
      console.log(`Removed ${result.deletedCount} Twitter auth data records`);

      return result.deletedCount > 0;
    } catch (error) {
      console.error("Error removing Twitter auth data:", error);
      return false;
    }
  }

  /**
   * Get Twitter auth data by organization and server_id (author_id)
   */
  static async getTwitterAuthDataByServerId(
    orgId: string,
    serverId: string
  ): Promise<any | null> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return null;
      }

      return await TwitterAuthData.findOne({
        orgId,
        organizationGId: organization.g_id,
        twitterUserId: serverId,
        isActive: true,
      }).select({
        accessToken: 0,
        refreshToken: 0,
        rawTokenResponse: 0,
      });
    } catch (error) {
      console.error("Error getting Twitter auth data by server ID:", error);
      return null;
    }
  }

  /**
   * Check if Twitter access token is expired
   */
  static isTokenExpired(authData: any): boolean {
    if (!authData.lastTokenRefresh || !authData.expiresIn) {
      return false; // Assume valid if no expiration data
    }

    const expirationTime =
      new Date(authData.lastTokenRefresh).getTime() + authData.expiresIn * 1000;
    return Date.now() >= expirationTime;
  }

  /**
   * Get valid access token (refresh if needed)
   */
  static async getValidAccessToken(
    userId: string,
    orgId: string,
    twitterUserId: string
  ): Promise<string | null> {
    try {
      const authData = await this.getTwitterAuthDataWithTokens(
        userId,
        orgId,
        twitterUserId
      );

      if (!authData) {
        return null;
      }

      // If token is not expired, return it
      if (!this.isTokenExpired(authData)) {
        return authData.accessToken;
      }

      // If token is expired and we have a refresh token, try to refresh
      if (authData.refreshToken) {
        const newTokenData = await this.refreshAccessToken(
          authData.refreshToken
        );

        if (newTokenData) {
          // Update the stored auth data with new tokens
          await this.updateTwitterAuthData(userId, orgId, twitterUserId, {
            accessToken: newTokenData.access_token,
            refreshToken: newTokenData.refresh_token || authData.refreshToken,
            expiresIn: newTokenData.expires_in,
            lastTokenRefresh: new Date(),
          });

          return newTokenData.access_token;
        }
      }

      return null;
    } catch (error) {
      console.error("Error getting valid access token:", error);
      return null;
    }
  }

  /**
   * Refresh Twitter access token
   */
  private static async refreshAccessToken(
    refreshToken: string
  ): Promise<any | null> {
    try {
      const response = await fetch("https://api.twitter.com/2/oauth2/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${Buffer.from(
            `${process.env.TWITTER_CLIENT_ID}:${process.env.TWITTER_CLIENT_SECRET}`
          ).toString("base64")}`,
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }),
      });

      if (!response.ok) {
        console.error("Token refresh failed:", await response.text());
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error("Error refreshing access token:", error);
      return null;
    }
  }
}
