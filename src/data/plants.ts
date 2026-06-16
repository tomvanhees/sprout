import { LightLevel, SoilType, ThirstLevel } from '@/types';

export interface Species {
  id: string;
  commonName: string;
  latinName?: string;
  aliases?: string[];
  thirst: ThirstLevel;
  light: LightLevel;
  soil: SoilType;
  typicalHeightCm?: number;
  repotEveryMonths?: number;
  careNotes: string;
}

/** Bump when the catalog content changes; stored on plants seeded from it so
 *  stale defaults can be detected later. */
export const CATALOG_VERSION = 1;

// ~40 common houseplants, author-vetted from common care references. Values are
// starting estimates the user can override. (Future: expand via Open Plantbook.)
export const SPECIES: Species[] = [
  { id: 'monstera-deliciosa', commonName: 'Monstera', latinName: 'Monstera deliciosa', aliases: ['swiss cheese plant'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 90, repotEveryMonths: 18, careNotes: 'Let the top 3-5cm of soil dry between waterings. Loves bright, indirect light and a moss pole to climb.' },
  { id: 'pothos', commonName: 'Pothos', latinName: 'Epipremnum aureum', aliases: ['devils ivy', "devil's ivy"], thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 30, repotEveryMonths: 18, careNotes: 'Very forgiving. Water when the top soil dries; tolerates low light but grows faster in bright, indirect light.' },
  { id: 'snake-plant', commonName: 'Snake Plant', latinName: 'Dracaena trifasciata', aliases: ['sansevieria', 'mother-in-laws tongue'], thirst: 'low', light: 'low', soil: 'draining', typicalHeightCm: 60, repotEveryMonths: 36, careNotes: 'Drought-tolerant — water sparingly and let it dry out fully. Overwatering causes rot. Tolerates low light.' },
  { id: 'zz-plant', commonName: 'ZZ Plant', latinName: 'Zamioculcas zamiifolia', aliases: ['zz', 'zanzibar gem'], thirst: 'low', light: 'low', soil: 'draining', typicalHeightCm: 60, repotEveryMonths: 24, careNotes: 'Stores water in its rhizomes — water only when fully dry. Thrives on neglect and low light.' },
  { id: 'peace-lily', commonName: 'Peace Lily', latinName: 'Spathiphyllum', aliases: ['spath'], thirst: 'high', light: 'medium', soil: 'retentive', typicalHeightCm: 45, repotEveryMonths: 18, careNotes: 'Likes consistently moist soil; droops dramatically when thirsty then perks back up. Keep out of direct sun.' },
  { id: 'spider-plant', commonName: 'Spider Plant', latinName: 'Chlorophytum comosum', aliases: ['airplane plant'], thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 30, repotEveryMonths: 18, careNotes: 'Water when the top soil dries. Produces baby plantlets you can propagate. Sensitive to fluoride in tap water.' },
  { id: 'fiddle-leaf-fig', commonName: 'Fiddle-Leaf Fig', latinName: 'Ficus lyrata', aliases: ['fiddle leaf'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 150, repotEveryMonths: 24, careNotes: 'Wants bright light and a consistent routine; hates being moved or sitting in water. Let the top few cm dry out.' },
  { id: 'rubber-plant', commonName: 'Rubber Plant', latinName: 'Ficus elastica', aliases: ['rubber tree', 'rubber fig'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 100, repotEveryMonths: 24, careNotes: 'Let the top soil dry between waterings. Wipe the large leaves to keep them glossy and dust-free.' },
  { id: 'aloe-vera', commonName: 'Aloe Vera', latinName: 'Aloe barbadensis', aliases: ['aloe'], thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 30, repotEveryMonths: 24, careNotes: 'A succulent — soak then let dry completely. Needs bright light and a gritty, fast-draining mix.' },
  { id: 'cactus', commonName: 'Cactus', latinName: 'Cactaceae', aliases: ['desert cactus'], thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 20, repotEveryMonths: 36, careNotes: 'Water rarely and only when bone dry; in winter almost not at all. Full sun and cactus soil.' },
  { id: 'succulent', commonName: 'Succulent', latinName: 'Succulent (assorted)', aliases: ['echeveria'], thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 12, repotEveryMonths: 24, careNotes: 'Soak-and-dry: water deeply then wait until fully dry. Wrinkled leaves mean thirsty. Bright light prevents stretching.' },
  { id: 'boston-fern', commonName: 'Boston Fern', latinName: 'Nephrolepis exaltata', aliases: ['fern'], thirst: 'high', light: 'medium', soil: 'retentive', typicalHeightCm: 50, repotEveryMonths: 18, careNotes: 'Keep soil evenly moist and humidity high; crispy fronds mean too dry. Avoid direct sun.' },
  { id: 'maidenhair-fern', commonName: 'Maidenhair Fern', latinName: 'Adiantum', thirst: 'high', light: 'medium', soil: 'retentive', typicalHeightCm: 35, repotEveryMonths: 18, careNotes: 'Never let it dry out — even one dry spell browns the delicate fronds. Loves humidity.' },
  { id: 'orchid-phalaenopsis', commonName: 'Orchid', latinName: 'Phalaenopsis', aliases: ['moth orchid', 'phal'], thirst: 'low', light: 'medium', soil: 'draining', typicalHeightCm: 40, repotEveryMonths: 24, careNotes: 'Water weekly by soaking the bark mix, then drain fully; never leave roots wet. Bright, indirect light.' },
  { id: 'philodendron', commonName: 'Philodendron', latinName: 'Philodendron', aliases: ['heartleaf philodendron'], thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 40, repotEveryMonths: 18, careNotes: 'Let the top soil dry between waterings. Easygoing in medium to bright indirect light.' },
  { id: 'calathea', commonName: 'Calathea', latinName: 'Calathea', aliases: ['prayer plant', 'maranta'], thirst: 'high', light: 'medium', soil: 'retentive', typicalHeightCm: 45, repotEveryMonths: 18, careNotes: 'Fussy about moisture and humidity; use filtered water and keep soil lightly moist. Curling leaves mean it is thirsty or the air is dry.' },
  { id: 'dracaena', commonName: 'Dracaena', latinName: 'Dracaena', aliases: ['dragon tree', 'dracaena marginata'], thirst: 'low', light: 'medium', soil: 'standard', typicalHeightCm: 90, repotEveryMonths: 24, careNotes: 'Let soil dry out between waterings. Sensitive to fluoride — use filtered water if leaf tips brown.' },
  { id: 'aglaonema', commonName: 'Chinese Evergreen', latinName: 'Aglaonema', aliases: ['aglaonema'], thirst: 'medium', light: 'low', soil: 'standard', typicalHeightCm: 40, repotEveryMonths: 24, careNotes: 'Tolerates low light well. Water when the top soil dries; keep away from cold drafts.' },
  { id: 'anthurium', commonName: 'Anthurium', latinName: 'Anthurium', aliases: ['flamingo flower'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 40, repotEveryMonths: 18, careNotes: 'Likes bright, indirect light and a chunky, airy mix. Let the top soil dry slightly; high humidity boosts blooms.' },
  { id: 'jade-plant', commonName: 'Jade Plant', latinName: 'Crassula ovata', aliases: ['money plant', 'jade'], thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 40, repotEveryMonths: 36, careNotes: 'A succulent tree — water only when soil is dry. Needs lots of light to stay compact.' },
  { id: 'string-of-pearls', commonName: 'String of Pearls', latinName: 'Senecio rowleyanus', thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 15, repotEveryMonths: 24, careNotes: 'Water when the pearls look slightly shrivelled; very prone to rot if overwatered. Bright light.' },
  { id: 'english-ivy', commonName: 'English Ivy', latinName: 'Hedera helix', aliases: ['ivy'], thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 25, repotEveryMonths: 18, careNotes: 'Keep soil lightly moist. Enjoys cooler rooms and bright, indirect light; mist to deter spider mites.' },
  { id: 'parlor-palm', commonName: 'Parlor Palm', latinName: 'Chamaedorea elegans', aliases: ['palm'], thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 70, repotEveryMonths: 36, careNotes: 'Let the top soil dry slightly; sensitive to overwatering. Tolerates lower light than most palms.' },
  { id: 'areca-palm', commonName: 'Areca Palm', latinName: 'Dypsis lutescens', aliases: ['butterfly palm'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 120, repotEveryMonths: 24, careNotes: 'Keep soil lightly moist in summer, drier in winter. Bright, indirect light and decent humidity.' },
  { id: 'birds-nest-fern', commonName: "Bird's Nest Fern", latinName: 'Asplenium nidus', thirst: 'medium', light: 'medium', soil: 'retentive', typicalHeightCm: 40, repotEveryMonths: 24, careNotes: 'Water around the edges, not into the central rosette. Keep moist and humid, out of direct sun.' },
  { id: 'croton', commonName: 'Croton', latinName: 'Codiaeum variegatum', thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 60, repotEveryMonths: 24, careNotes: 'Needs bright light for vivid colour. Keep evenly moist; drops leaves if it dries out or is moved.' },
  { id: 'dieffenbachia', commonName: 'Dieffenbachia', latinName: 'Dieffenbachia', aliases: ['dumb cane'], thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 80, repotEveryMonths: 18, careNotes: 'Let the top soil dry between waterings. Sap is irritating — keep away from pets and children.' },
  { id: 'schefflera', commonName: 'Umbrella Plant', latinName: 'Schefflera', aliases: ['schefflera', 'umbrella tree'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 100, repotEveryMonths: 24, careNotes: 'Water when the top soil dries; leggy growth means too little light. Bright, indirect light.' },
  { id: 'yucca', commonName: 'Yucca', latinName: 'Yucca elephantipes', thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 100, repotEveryMonths: 36, careNotes: 'Very drought-tolerant — water sparingly and let dry fully. Full sun to bright light.' },
  { id: 'ponytail-palm', commonName: 'Ponytail Palm', latinName: 'Beaucarnea recurvata', thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 60, repotEveryMonths: 36, careNotes: 'Stores water in its swollen base — water only when fully dry. Loves bright light.' },
  { id: 'string-of-hearts', commonName: 'String of Hearts', latinName: 'Ceropegia woodii', thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 15, repotEveryMonths: 24, careNotes: 'Semi-succulent trailer; let dry between waterings. Bright light keeps the heart pattern strong.' },
  { id: 'tradescantia', commonName: 'Tradescantia', latinName: 'Tradescantia zebrina', aliases: ['inch plant', 'wandering jew'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 20, repotEveryMonths: 18, careNotes: 'Keep lightly moist; fast-growing. Bright light keeps the purple/silver colours vivid. Pinch to keep bushy.' },
  { id: 'begonia', commonName: 'Begonia', latinName: 'Begonia', thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 30, repotEveryMonths: 18, careNotes: 'Water when the top soil dries; avoid wetting the leaves. Bright, indirect light and good airflow.' },
  { id: 'african-violet', commonName: 'African Violet', latinName: 'Saintpaulia', thirst: 'medium', light: 'medium', soil: 'retentive', typicalHeightCm: 12, repotEveryMonths: 12, careNotes: 'Water from the bottom with room-temperature water; never wet the fuzzy leaves. Bright, indirect light for blooms.' },
  { id: 'peperomia', commonName: 'Peperomia', latinName: 'Peperomia', thirst: 'low', light: 'medium', soil: 'draining', typicalHeightCm: 20, repotEveryMonths: 24, careNotes: 'Semi-succulent leaves store water — let dry between waterings. Prone to rot if kept too wet.' },
  { id: 'hoya', commonName: 'Hoya', latinName: 'Hoya carnosa', aliases: ['wax plant'], thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 30, repotEveryMonths: 36, careNotes: 'Let dry between waterings; likes being slightly root-bound. Bright light encourages the waxy flower clusters.' },
  { id: 'monstera-adansonii', commonName: 'Monstera Adansonii', latinName: 'Monstera adansonii', aliases: ['swiss cheese vine'], thirst: 'medium', light: 'bright', soil: 'standard', typicalHeightCm: 40, repotEveryMonths: 18, careNotes: 'Let the top soil dry slightly. Loves humidity and a support to climb; bright, indirect light.' },
  { id: 'basil', commonName: 'Basil', latinName: 'Ocimum basilicum', aliases: ['herbs'], thirst: 'high', light: 'bright', soil: 'retentive', typicalHeightCm: 25, repotEveryMonths: 12, careNotes: 'Keep soil consistently moist and give it lots of light. Pinch flower buds to keep leaves coming.' },
  { id: 'mint', commonName: 'Mint', latinName: 'Mentha', aliases: ['herbs'], thirst: 'high', light: 'bright', soil: 'retentive', typicalHeightCm: 25, repotEveryMonths: 12, careNotes: 'Thirsty and vigorous — keep moist and in bright light. Harvest often to keep it bushy.' },
  { id: 'lucky-bamboo', commonName: 'Lucky Bamboo', latinName: 'Dracaena sanderiana', thirst: 'medium', light: 'medium', soil: 'standard', typicalHeightCm: 40, repotEveryMonths: 24, careNotes: 'Often grown in water; if potted, keep soil lightly moist. Sensitive to fluoride — use filtered water.' },
  { id: 'kalanchoe', commonName: 'Kalanchoe', latinName: 'Kalanchoe blossfeldiana', thirst: 'low', light: 'bright', soil: 'draining', typicalHeightCm: 25, repotEveryMonths: 24, careNotes: 'Succulent — let dry between waterings. Needs bright light to rebloom.' },
];

function normalize(s: string): string {
  return s.toLowerCase().trim();
}

export function getSpecies(id: string): Species | undefined {
  return SPECIES.find((s) => s.id === id);
}

/** Case-insensitive search over common name, latin name and aliases. */
export function findSpecies(query: string): Species[] {
  const q = normalize(query);
  if (!q) return SPECIES;
  return SPECIES.filter((s) => {
    if (normalize(s.commonName).includes(q)) return true;
    if (s.latinName && normalize(s.latinName).includes(q)) return true;
    return (s.aliases ?? []).some((a) => normalize(a).includes(q));
  });
}
