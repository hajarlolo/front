import { Role } from './role';

export interface User {
  id: number;
  email?: string;
  username: string;
  password?: string;
  fullname?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatar?: string;
  photo?: string;
  appRoles: any[];
  role?: Role;
  permissions?: string[];
  enabled?: boolean;
}
