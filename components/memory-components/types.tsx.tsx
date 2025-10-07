// Type definitions for Memory page components

export type BrandAsset = {
    originalName: string;
    s3Key: string;
    s3Url: string;
    contentType: string;
    size: number;
  };
  
  export interface CustomerProfile {
    id: string;
    name: string;
    description: string;
    keyNeeds: string;
    preferredContent: string;
  }
  
  export interface UploadedDocument {
    id: string;
    name: string;
    content: string;
    type: string;
    size: number;
    uploadDate: Date;
    s3Url: string;
    category: string;
    contentType: string;
  }
  
  export interface ChangeLogEntry {
    _id?: string;
    tab: string;
    edited_sec: string;
    action: string;
    timestamp: Date;
    previous_state: string;
    new_state: string;
    user: string;
    organization_id: string;
  }
  
  export interface MemoryStats {
    customerProfilesCount: number;
    documentsCount: number;
    channelsCount: number;
    completenessPercentage: number;
  }
  
  export interface ToastState {
    show: boolean;
    message: string;
  }