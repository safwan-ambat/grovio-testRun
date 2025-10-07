"use server";
import { auth } from "@clerk/nextjs/server";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import OrgCredit from "@/app/database/models/OrgCredit";

interface LeanOrganization {
  g_id: string;
  externalOrgId?: string;
  organizationName?: string;
  slug?: string;
  onboardingCompleted?: boolean;
  onboarding_step_completed?: number;
  websiteUrl?: string;
  mission?: string;
  imageUrl?: string;
  created_at?: string | Date;
  updated_at?: string | Date;
  _id?: any;
  [key: string]: any; // allow extra props
}

interface LeanOrgCredit {
  org_id: string;
  credit_left: number;
  Last_update?: string | Date;
  Org_limit_daily?: number;
  Org_limit_monthly?: number;
  _id?: any;
  [key: string]: any;
}

export const getCreditDetail = async () => {
  try {
    const { userId, orgId } = await auth();
    if (!userId || !orgId) {
      return null;
    }
    await dbConnect();
    const orgDoc = (await Organization.findOne({ externalOrgId: orgId })
      .lean()
      .exec()) as LeanOrganization | null;
    if (!orgDoc) {
      return null;
    }
    const creditDoc = (await OrgCredit.findOne({ org_id: orgDoc.g_id })
      .lean()
      .exec()) as LeanOrgCredit | null;
    if (!creditDoc) {
      return null;
    }
    // Deep serialize to remove any BSON ObjectId / Date objects & toJSON methods
    const org = JSON.parse(JSON.stringify(orgDoc));
    const credit = JSON.parse(JSON.stringify(creditDoc));

    return { org, credit };
  } catch (error) {
    console.error("Error getting credit detail:", error);
    return null;
  }
};
