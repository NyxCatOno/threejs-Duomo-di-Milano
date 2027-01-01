// Observations of the numbered Fabbrica cards, linked by catalogue.ts.
// Anatomical right hand first. Occluded parts, depth, yaw and backs are inferred.
// G39 is explicitly vacant in the published restoration record. Other omissions
// use the terrace profiles, Joan study or the separately modelled Madonnina.
export type Gesture =
  | 'chest'
  | 'side'
  | 'hip'
  | 'reach'
  | 'gather'
  | 'raised'
  | 'high'
  | 'cross'
  | 'pray'
  | 'lift'
  | 'low'
  | 'standard';
type Garment = 'vestment' | 'mantle' | 'wrap' | 'tunic' | 'cloak' | 'armour' | 'robe' | 'classical';
type Crown = 'curls' | 'long' | 'tonsure' | 'mitre' | 'hat' | 'helm' | 'crest' | 'veil' | 'beard';
type Attribute =
  | 'book'
  | 'branch'
  | 'cross'
  | 'palm'
  | 'roses'
  | 'garland'
  | 'flowers'
  | 'lance'
  | 'banner'
  | 'flag'
  | 'scroll'
  | 'wings'
  | 'sword';
export type Study = [Garment, Crown, Gesture, Gesture, number, Attribute?];
export const studies: Partial<Record<number, Study>> = {
  2: ['wrap', 'long', 'raised', 'gather', -1],
  3: ['vestment', 'mitre', 'raised', 'side', 0],
  4: ['wrap', 'curls', 'reach', 'gather', -2],
  5: ['armour', 'helm', 'standard', 'side', 1, 'banner'],
  6: ['armour', 'long', 'hip', 'standard', -1, 'flag'],
  7: ['wrap', 'curls', 'gather', 'low', 1],
  8: ['vestment', 'hat', 'chest', 'gather', -2],
  9: ['tunic', 'curls', 'side', 'chest', 1],
  19: ['mantle', 'long', 'side', 'chest', 1],
  20: ['wrap', 'curls', 'low', 'chest', 0],
  21: ['cloak', 'curls', 'side', 'hip', -2],
  22: ['cloak', 'curls', 'high', 'gather', 1],
  23: ['tunic', 'helm', 'gather', 'hip', -2, 'lance'],
  24: ['cloak', 'curls', 'chest', 'reach', -1],
  25: ['armour', 'helm', 'standard', 'hip', -2, 'lance'],
  26: ['vestment', 'tonsure', 'cross', 'cross', -1],
  27: ['wrap', 'curls', 'chest', 'gather', 1],
  28: ['wrap', 'long', 'gather', 'side', 2],
  33: ['cloak', 'curls', 'hip', 'raised', -1],
  34: ['tunic', 'curls', 'low', 'raised', 1],
  35: ['vestment', 'beard', 'chest', 'side', -1],
  36: ['mantle', 'beard', 'raised', 'gather', -1],
  37: ['vestment', 'tonsure', 'pray', 'pray', 0],
  38: ['wrap', 'curls', 'raised', 'gather', 1],
  40: ['classical', 'long', 'side', 'side', -1],
  41: ['vestment', 'beard', 'reach', 'gather', -2],
  42: ['tunic', 'curls', 'low', 'gather', 1],
  43: ['tunic', 'beard', 'lift', 'side', 2, 'branch'],
  44: ['mantle', 'curls', 'chest', 'gather', 1],
  45: ['cloak', 'long', 'low', 'cross', 1, 'roses'],
  46: ['cloak', 'long', 'chest', 'high', 2, 'wings'],
  47: ['robe', 'long', 'gather', 'lift', 1, 'garland'],
  48: ['mantle', 'curls', 'chest', 'raised', 2, 'flowers'],
  49: ['cloak', 'curls', 'lift', 'hip', -1],
  50: ['tunic', 'helm', 'chest', 'side', -1],
  51: ['vestment', 'veil', 'chest', 'gather', -2],
  52: ['wrap', 'curls', 'lift', 'side', 2],
  53: ['cloak', 'curls', 'chest', 'low', 1],
  54: ['wrap', 'long', 'side', 'lift', 2, 'scroll'],
  55: ['wrap', 'curls', 'side', 'raised', 2, 'palm'],
  56: ['wrap', 'curls', 'chest', 'reach', 1],
  58: ['tunic', 'curls', 'raised', 'side', -1],
  59: ['vestment', 'tonsure', 'raised', 'gather', 0],
  60: ['cloak', 'curls', 'high', 'side', 1],
  61: ['armour', 'crest', 'hip', 'side', -1],
  62: ['cloak', 'curls', 'raised', 'gather', 1],
  63: ['mantle', 'curls', 'cross', 'gather', -1],
  64: ['armour', 'beard', 'high', 'side', -2],
  65: ['armour', 'helm', 'standard', 'side', -1, 'lance'],
  66: ['mantle', 'beard', 'pray', 'pray', 0],
  67: ['wrap', 'beard', 'gather', 'low', -1],
  68: ['wrap', 'curls', 'chest', 'side', -1],
  69: ['wrap', 'curls', 'cross', 'cross', 1],
  70: ['cloak', 'curls', 'chest', 'gather', 1],
  71: ['vestment', 'beard', 'chest', 'lift', -1, 'book'],
  72: ['cloak', 'long', 'chest', 'chest', -1],
  73: ['vestment', 'beard', 'lift', 'lift', 0, 'book'],
  74: ['robe', 'long', 'lift', 'gather', 1],
  75: ['tunic', 'beard', 'raised', 'low', 1],
  76: ['armour', 'curls', 'side', 'side', 0],
  77: ['mantle', 'beard', 'gather', 'cross', -2],
  78: ['tunic', 'curls', 'side', 'chest', 0],
  79: ['robe', 'curls', 'gather', 'chest', -1],
  80: ['cloak', 'curls', 'side', 'side', -1],
  81: ['vestment', 'tonsure', 'gather', 'low', 1, 'sword'],
  82: ['vestment', 'mitre', 'raised', 'chest', 1],
  83: ['tunic', 'long', 'side', 'raised', 1],
  84: ['mantle', 'beard', 'raised', 'gather', -1],
  85: ['mantle', 'beard', 'chest', 'side', 0],
  86: ['mantle', 'curls', 'gather', 'side', 1],
  90: ['mantle', 'crest', 'side', 'chest', 1],
  91: ['cloak', 'curls', 'raised', 'hip', -1],
  92: ['armour', 'curls', 'hip', 'hip', -1],
  93: ['tunic', 'long', 'gather', 'raised', 1],
  94: ['tunic', 'curls', 'low', 'raised', 0],
  95: ['vestment', 'beard', 'chest', 'lift', -2],
  96: ['tunic', 'curls', 'high', 'chest', 1],
  97: ['armour', 'helm', 'side', 'hip', 0],
  98: ['vestment', 'mitre', 'pray', 'pray', -1],
  99: ['vestment', 'mitre', 'chest', 'chest', 1],
  100: ['tunic', 'curls', 'pray', 'pray', 0],
  101: ['tunic', 'curls', 'gather', 'side', 1, 'palm'],
  102: ['mantle', 'long', 'cross', 'gather', 1],
  103: ['vestment', 'veil', 'lift', 'lift', 0, 'book'],
  104: ['wrap', 'long', 'hip', 'raised', 2],
  105: ['robe', 'long', 'side', 'chest', 1],
  106: ['cloak', 'curls', 'lift', 'side', -1],
  107: ['tunic', 'long', 'lift', 'lift', -1, 'cross'],
  108: ['mantle', 'long', 'chest', 'reach', -1],
  109: ['mantle', 'long', 'gather', 'side', 1],
  110: ['mantle', 'long', 'cross', 'gather', 1],
  111: ['mantle', 'curls', 'cross', 'chest', 1],
  115: ['robe', 'long', 'raised', 'gather', -1, 'wings'],
  116: ['cloak', 'curls', 'side', 'side', 1],
  117: ['mantle', 'beard', 'gather', 'side', -1],
  118: ['armour', 'crest', 'high', 'side', 1, 'lance'],
};
