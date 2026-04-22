import { cn } from '@/lib/utils';

export interface RoleBadgeProps {
  role: 'owner' | 'member';
}

function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <span className={cn('role-badge', role === 'owner' ? 'role-badge--owner' : 'role-badge--member')}>
      {role === 'owner' ? 'Owner' : 'Member'}
    </span>
  );
}

export default RoleBadge;
