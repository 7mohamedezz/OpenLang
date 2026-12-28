import {
  BookOpen,
  Bot,
  BriefcaseBusiness,
  Coffee,
  Compass,
  Crown,
  Feather,
  GraduationCap,
  Hotel,
  Landmark,
  Laptop,
  Lightbulb,
  Plane,
  Search,
  ScrollText,
  Sparkles,
  Stethoscope,
  TrendingUp,
  UserRound,
  CircleHelp,
  type LucideIcon
} from 'lucide-react';

const iconByName: Record<string, LucideIcon> = {
  BookOpen,
  Bot,
  BriefcaseBusiness,
  Coffee,
  Compass,
  Crown,
  Feather,
  GraduationCap,
  Hotel,
  Landmark,
  Laptop,
  Lightbulb,
  Plane,
  Search,
  ScrollText,
  Sparkles,
  Stethoscope,
  TrendingUp,
  UserRound
};

const iconByLower = Object.fromEntries(
  Object.entries(iconByName).map(([key, value]) => [key.toLowerCase(), value])
);

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;

interface IconFromNameProps {
  name: string;
  size?: number;
  color?: string;
}

export const IconFromName = ({ name, size = 24, color = 'currentColor' }: IconFromNameProps) => {
  const trimmed = (name || '').trim();
  const Icon = iconByName[trimmed] || iconByLower[trimmed.toLowerCase()];
  if (Icon) return <Icon size={size} color={color} aria-hidden="true" />;
  if (trimmed && EMOJI_PATTERN.test(trimmed)) {
    return (
      <span
        aria-hidden="true"
        style={{
          fontSize: Math.round(size * 0.95),
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size
        }}
      >
        {trimmed}
      </span>
    );
  }
  return <CircleHelp size={size} color={color} aria-hidden="true" />;
};
