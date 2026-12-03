import { Brush, Crown, Eye, Flower2, Hand, Scissors, Sparkles, Waves, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  scissors: Scissors,
  brush: Brush,
  hand: Hand,
  crown: Crown,
  eye: Eye,
  sparkles: Sparkles,
  spool: Flower2,
  grip: Waves,
};

export default function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && icons[name]) || Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
