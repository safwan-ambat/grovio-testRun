import { useEffect, useCallback } from "react";
import { useAuth, useOrganizationList } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

interface UseOrganizationSyncOptions {
  redirectOnNoOrg?: string;
  redirectOnOrgChange?: string;
  onOrgChange?: (orgId: string | null) => void;
}

export function useOrganizationSync(options: UseOrganizationSyncOptions = {}) {
  const {
    redirectOnNoOrg = "/organization-wait-page",
    redirectOnOrgChange,
    onOrgChange,
  } = options;

  const { userId, orgId } = useAuth();
  const router = useRouter();
  const organizationList = useOrganizationList({
    userMemberships: {
      infinite: true,
    },
  });

  const checkAndSyncOrganization = useCallback(async () => {
    if (!organizationList.isLoaded || !userId) return;

    const { setActive, userMemberships } = organizationList;

    if (!setActive || !userMemberships.data) return;

    // User has no active org but has memberships
    if (!orgId && userMemberships.data.length > 0) {
      const firstOrgId = userMemberships.data[0].organization.id;
      await setActive({ organization: firstOrgId });
      onOrgChange?.(firstOrgId);

      if (redirectOnOrgChange) {
        router.push(redirectOnOrgChange);
      } else {
        router.refresh();
      }
      return;
    }

    // User has active org but no memberships
    if (orgId && userMemberships.data.length === 0) {
      await setActive({ organization: null });
      onOrgChange?.(null);
      router.push(redirectOnNoOrg);
      return;
    }

    // Check if active org is still valid
    if (orgId && userMemberships.data.length > 0) {
      const hasActiveMembership = userMemberships.data.some(
        (membership) => membership.organization.id === orgId
      );

      if (!hasActiveMembership) {
        const firstOrgId = userMemberships.data[0].organization.id;
        await setActive({ organization: firstOrgId });
        onOrgChange?.(firstOrgId);

        if (redirectOnOrgChange) {
          router.push(redirectOnOrgChange);
        } else {
          router.refresh();
        }
      }
    }
  }, [
    organizationList,
    userId,
    orgId,
    router,
    redirectOnNoOrg,
    redirectOnOrgChange,
    onOrgChange,
  ]);

  useEffect(() => {
    checkAndSyncOrganization();
  }, [checkAndSyncOrganization]);

  return {
    orgId,
    userId,
    isLoaded: organizationList.isLoaded,
    userMemberships: organizationList.userMemberships,
    checkAndSyncOrganization,
  };
}
