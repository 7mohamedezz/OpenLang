import {
  BriefcaseBusiness,
  Coffee,
  GraduationCap,
  Hotel,
  Landmark,
  Laptop,
  Plane,
  Search,
  ScrollText,
  Stethoscope,
  TrendingUp,
  UserRound,
  CircleHelp,
  type LucideIcon
} from 'lucide-react';

const iconByName: Record<string, LucideIcon> = {
  BriefcaseBusiness,
  Coffee,
  GraduationCap,
  Hotel,
  Landmark,
  Laptop,
  Plane,
  Search,
  ScrollText,
  Stethoscope,
  TrendingUp,
  UserRound
};

interface IconFromNameProps {
  name: string;
  size?: number;
  color?: string;
}

export const IconFromName = ({ name, size = 24, color = 'currentColor' }: IconFromNameProps) => {
  const Icon = iconByName[name] || CircleHelp;
  return <Icon size={size} color={color} aria-hidden="true" />;
};
