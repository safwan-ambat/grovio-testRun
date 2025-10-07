import { PricingTable } from "@clerk/nextjs";
import React from "react";

const page = () => {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Pro Plan</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One simple plan with everything you need to run Grovio. Start your
          15-day free trial today.
        </p>
      </div>

      <div id="clerk-pricing" className="mt-10">
        <PricingTable />
      </div>
    </div>
  );
};

export default page;
