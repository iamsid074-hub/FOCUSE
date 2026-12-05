import type { SoundId } from "@/lib/types";

export interface SoundChannelMeta {
  id: SoundId;
  name: string;
  category: "Nature" | "Noise" | "Ambience";
  description: string;
  engineMode: "procedural" | "asset";
  assetSlotPath: string;
}

export const SOUND_CHANNELS: SoundChannelMeta[] = [
  {
    id: "rain",
    name: "Rain",
    category: "Nature",
    description: "Steady rainfall with soft high-frequency droplets",
    engineMode: "procedural",
    assetSlotPath: "/audio/rain.mp3",
  },
  {
    id: "thunderstorm",
    name: "Thunderstorm",
    category: "Nature",
    description: "Deep rolling distant thunder over rainfall",
    engineMode: "procedural",
    assetSlotPath: "/audio/thunderstorm.mp3",
  },
  {
    id: "forest",
    name: "Forest",
    category: "Nature",
    description: "Rustling canopy breeze and gentle woodland texture",
    engineMode: "procedural",
    assetSlotPath: "/audio/forest.mp3",
  },
  {
    id: "ocean",
    name: "Ocean Waves",
    category: "Nature",
    description: "Slow rhythmic surf swells rolling onto shore",
    engineMode: "procedural",
    assetSlotPath: "/audio/ocean.mp3",
  },
  {
    id: "fireplace",
    name: "Fireplace",
    category: "Ambience",
    description: "Warm low hearth rumble with subtle ember crackles",
    engineMode: "procedural",
    assetSlotPath: "/audio/fireplace.mp3",
  },
  {
    id: "white_noise",
    name: "White Noise",
    category: "Noise",
    description: "Uniform full-spectrum masking noise",
    engineMode: "procedural",
    assetSlotPath: "/audio/white_noise.mp3",
  },
  {
    id: "brown_noise",
    name: "Brown Noise",
    category: "Noise",
    description: "Deep, warm low-frequency focus noise",
    engineMode: "procedural",
    assetSlotPath: "/audio/brown_noise.mp3",
  },
  {
    id: "pink_noise",
    name: "Pink Noise",
    category: "Noise",
    description: "Balanced octave-weighted noise for calm concentration",
    engineMode: "procedural",
    assetSlotPath: "/audio/pink_noise.mp3",
  },
  {
    id: "cafe",
    name: "Cafe Ambience",
    category: "Ambience",
    description: "Soft room murmur and warm acoustic background",
    engineMode: "procedural",
    assetSlotPath: "/audio/cafe.mp3",
  },
  {
    id: "wind",
    name: "Wind",
    category: "Nature",
    description: "Sweeping high-altitude air currents",
    engineMode: "procedural",
    assetSlotPath: "/audio/wind.mp3",
  },
  {
    id: "night",
    name: "Night Ambience",
    category: "Nature",
    description: "Quiet nocturnal air with soft distant pulse",
    engineMode: "procedural",
    assetSlotPath: "/audio/night.mp3",
  },
];
