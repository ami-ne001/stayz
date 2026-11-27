'use client';

import {
  Wifi,
  Tv,
  Wind,
  Flame,
  Snowflake,
  Laptop,
  Plug,
  Zap,
  Utensils,
  Coffee,
  Refrigerator,
  Microwave,
  Wine,
  Bath,
  ShowerHead,
  Droplets,
  WashingMachine,
  Shirt,
  Waves,
  TreePine,
  Mountain,
  Sun,
  Umbrella,
  Tent,
  Car,
  Bike,
  Dumbbell,
  Music,
  Gamepad2,
  BookOpen,
  Sparkles,
  BedDouble,
  Baby,
  PawPrint,
  ShieldCheck,
  Key,
  Lock,
  Camera,
  FireExtinguisher,
  Bell,
  CigaretteOff,
  Accessibility,
  type LucideIcon,
} from 'lucide-react';

export interface AmenityIconOption {
  name: string;
  label: string;
  category: string;
  icon: LucideIcon;
}

export const AMENITY_ICON_OPTIONS: AmenityIconOption[] = [
  // Essentials & Tech
  { name: 'Wifi', label: 'Wi-Fi / Internet', category: 'Essentials', icon: Wifi },
  { name: 'Tv', label: 'TV / Streaming', category: 'Essentials', icon: Tv },
  { name: 'Wind', label: 'Air Conditioning', category: 'Essentials', icon: Wind },
  { name: 'Flame', label: 'Heating / Fireplace', category: 'Essentials', icon: Flame },
  { name: 'Snowflake', label: 'Cooling / Freezer', category: 'Essentials', icon: Snowflake },
  { name: 'Laptop', label: 'Workspace', category: 'Essentials', icon: Laptop },
  { name: 'Plug', label: 'EV Charger / Power', category: 'Essentials', icon: Plug },
  { name: 'Zap', label: 'Backup Power', category: 'Essentials', icon: Zap },

  // Kitchen & Dining
  { name: 'Utensils', label: 'Kitchen / Dining', category: 'Kitchen', icon: Utensils },
  { name: 'Coffee', label: 'Coffee Maker', category: 'Kitchen', icon: Coffee },
  { name: 'Refrigerator', label: 'Refrigerator', category: 'Kitchen', icon: Refrigerator },
  { name: 'Microwave', label: 'Microwave', category: 'Kitchen', icon: Microwave },
  { name: 'Wine', label: 'Bar / Wine Glasses', category: 'Kitchen', icon: Wine },

  // Bathroom & Laundry
  { name: 'Bath', label: 'Bathtub / Jacuzzi', category: 'Bath & Laundry', icon: Bath },
  { name: 'ShowerHead', label: 'Hot Shower', category: 'Bath & Laundry', icon: ShowerHead },
  { name: 'Droplets', label: 'Hot Water', category: 'Bath & Laundry', icon: Droplets },
  { name: 'WashingMachine', label: 'Washer', category: 'Bath & Laundry', icon: WashingMachine },
  { name: 'Shirt', label: 'Dryer / Iron', category: 'Bath & Laundry', icon: Shirt },

  // Outdoor & Views
  { name: 'Waves', label: 'Pool / Beachfront', category: 'Outdoors', icon: Waves },
  { name: 'TreePine', label: 'Garden / Nature', category: 'Outdoors', icon: TreePine },
  { name: 'Mountain', label: 'Mountain View', category: 'Outdoors', icon: Mountain },
  { name: 'Sun', label: 'Patio / Terrace', category: 'Outdoors', icon: Sun },
  { name: 'Umbrella', label: 'Beach Access', category: 'Outdoors', icon: Umbrella },
  { name: 'Tent', label: 'Outdoor / BBQ Area', category: 'Outdoors', icon: Tent },

  // Parking & Transport
  { name: 'Car', label: 'Free Parking', category: 'Transport', icon: Car },
  { name: 'Bike', label: 'Bicycles', category: 'Transport', icon: Bike },

  // Wellness & Leisure
  { name: 'Dumbbell', label: 'Gym / Fitness', category: 'Leisure', icon: Dumbbell },
  { name: 'Music', label: 'Sound System', category: 'Leisure', icon: Music },
  { name: 'Gamepad2', label: 'Game Console', category: 'Leisure', icon: Gamepad2 },
  { name: 'BookOpen', label: 'Books / Reading', category: 'Leisure', icon: BookOpen },
  { name: 'Sparkles', label: 'Luxury / General', category: 'Leisure', icon: Sparkles },

  // Bedroom & Family
  { name: 'BedDouble', label: 'Extra Bedding', category: 'Family', icon: BedDouble },
  { name: 'Baby', label: 'Crib / Kid Friendly', category: 'Family', icon: Baby },
  { name: 'PawPrint', label: 'Pets Allowed', category: 'Family', icon: PawPrint },

  // Safety & Access
  { name: 'ShieldCheck', label: '24/7 Security', category: 'Safety', icon: ShieldCheck },
  { name: 'Key', label: 'Self Check-in', category: 'Safety', icon: Key },
  { name: 'Lock', label: 'Smart Lock', category: 'Safety', icon: Lock },
  { name: 'Camera', label: 'Exterior Cameras', category: 'Safety', icon: Camera },
  { name: 'FireExtinguisher', label: 'Fire Extinguisher', category: 'Safety', icon: FireExtinguisher },
  { name: 'Bell', label: 'Smoke Alarm', category: 'Safety', icon: Bell },
  { name: 'CigaretteOff', label: 'Non-Smoking', category: 'Safety', icon: CigaretteOff },
  { name: 'Accessibility', label: 'Step-free Access', category: 'Safety', icon: Accessibility },
];

export const AMENITY_ICON_MAP: Record<string, LucideIcon> = AMENITY_ICON_OPTIONS.reduce(
  (acc, item) => {
    acc[item.name] = item.icon;
    return acc;
  },
  {} as Record<string, LucideIcon>
);

export function AmenityIcon({
  name,
  className = 'w-4 h-4',
}: {
  name?: string | null;
  className?: string;
}) {
  const IconComponent = (name && AMENITY_ICON_MAP[name]) || Sparkles;
  return <IconComponent className={className} />;
}
