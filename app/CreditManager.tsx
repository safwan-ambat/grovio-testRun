"use client";
import React, { useState, createContext, useContext } from "react";

interface CreditDetailData {
  org: any;
  credit: any;
}

interface CreditContextValue {
  creditDetail: CreditDetailData | null;
  setCreditDetail: React.Dispatch<
    React.SetStateAction<CreditDetailData | null>
  >;
}

const CreditContext = createContext<CreditContextValue | undefined>(undefined);

// Client provider expects server-fetched initialCreditDetail passed from a Server Component (e.g., RootLayout)
const CreditManager = ({
  children,
  initialCreditDetail,
}: {
  children: React.ReactNode;
  initialCreditDetail: CreditDetailData | null;
}) => {
  const [creditDetail, setCreditDetail] = useState(initialCreditDetail);

  return (
    <CreditContext.Provider value={{ creditDetail, setCreditDetail }}>
      {children}
    </CreditContext.Provider>
  );
};

export default CreditManager;

export const useCredit = () => {
  const context = useContext(CreditContext);
  if (context === undefined) {
    throw new Error("useCredit must be used within a CreditManager provider");
  }
  return context;
};
