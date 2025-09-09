/**
 * PropertyWare Adapter Type Definitions
 */

export interface PropertyWareConfig {
  username: string;
  password: string;
  url: string;
  wsdl: string;
  options?: {
    rateLimit?: number;
    retryAttempts?: number;
    retryDelay?: number;
    timeout?: number;
    batchSize?: number;
  };
}

export interface Portfolio {
  id: string;
  name: string;
  code?: string;
  active: boolean;
  address?: Address;
  propertyManager?: PropertyManager;
  createdDate?: Date;
  modifiedDate?: Date;
  customFields?: Record<string, any>;
}

export interface Building {
  id: string;
  portfolioId: string;
  name: string;
  address?: Address;
  units?: Unit[];
  totalUnits?: number;
  yearBuilt?: number;
  squareFeet?: number;
  type?: string;
  amenities?: string[];
  createdDate?: Date;
  modifiedDate?: Date;
  customFields?: Record<string, any>;
}

export interface Unit {
  id: string;
  buildingId: string;
  unitNumber: string;
  type?: string;
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  rent?: number;
  status?: 'Occupied' | 'Vacant' | 'Maintenance';
  leaseId?: string;
  customFields?: Record<string, any>;
}

export interface WorkOrder {
  id: string;
  portfolioId: string;
  buildingId?: string;
  unitId?: string;
  tenantId?: string;
  type: string;
  priority: 'Low' | 'Medium' | 'High' | 'Emergency';
  status: 'Open' | 'In Progress' | 'Completed' | 'Cancelled';
  description: string;
  requestedDate?: Date;
  scheduledDate?: Date;
  completedDate?: Date;
  assignedTo?: string;
  cost?: number;
  notes?: string;
  attachments?: Attachment[];
  customFields?: Record<string, any>;
}

export interface Lease {
  id: string;
  portfolioId: string;
  buildingId: string;
  unitId: string;
  tenantIds: string[];
  startDate: Date;
  endDate: Date;
  monthlyRent: number;
  securityDeposit?: number;
  status: 'Active' | 'Expired' | 'Terminated' | 'Pending';
  autoRenew?: boolean;
  terms?: string;
  customFields?: Record<string, any>;
}

export interface Tenant {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  mobile?: string;
  dateOfBirth?: Date;
  ssn?: string; // Should be encrypted
  employmentStatus?: string;
  employer?: string;
  monthlyIncome?: number;
  emergencyContact?: Contact;
  leaseIds?: string[];
  notes?: string;
  createdDate?: Date;
  modifiedDate?: Date;
  customFields?: Record<string, any>;
}

export interface Address {
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zipCode: string;
  country?: string;
}

export interface Contact {
  name: string;
  relationship?: string;
  phone?: string;
  email?: string;
}

export interface PropertyManager {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url?: string;
  uploadDate?: Date;
}

export interface PaginationOptions {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface WorkOrderFilters {
  portfolioId?: string;
  portfolioIds?: string[];
  buildingId?: string;
  unitId?: string;
  status?: string | string[];
  priority?: string | string[];
  type?: string;
  assignedTo?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface LeaseFilters {
  portfolioId?: string;
  buildingId?: string;
  unitId?: string;
  status?: string;
  expiresWithin?: number; // days
  tenantId?: string;
}

export interface PropertyWareError extends Error {
  code: string;
  statusCode?: number;
  details?: any;
}

// Input types for create/update operations
export type PortfolioInput = Omit<Portfolio, 'id' | 'createdDate' | 'modifiedDate'>;
export type BuildingInput = Omit<Building, 'id' | 'createdDate' | 'modifiedDate'>;
export type WorkOrderInput = Omit<WorkOrder, 'id'>;
export type LeaseInput = Omit<Lease, 'id'>;
export type TenantInput = Omit<Tenant, 'id' | 'createdDate' | 'modifiedDate'>;

export interface WorkOrderUpdate {
  id: string;
  data: Partial<WorkOrderInput>;
}