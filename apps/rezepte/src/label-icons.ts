// An icon for each label, from the words in it. A label without a known word gets a tag.
import {
  Beef,
  CakeSlice,
  Candy,
  Carrot,
  Coffee,
  CookingPot,
  Croissant,
  CupSoda,
  Drumstick,
  Dumbbell,
  Fish,
  Flame,
  Leaf,
  PartyPopper,
  Pizza,
  Salad,
  Snowflake,
  Soup,
  Tag,
  Vegan,
  Wheat,
  WheatOff,
  Zap,
  type LucideIcon,
} from "lucide-react";

/** The icons of the labels. The keys are the names of the icons in lowercase. */
export const LABEL_ICONS = {
  vegan: Vegan,
  leaf: Leaf,
  dumbbell: Dumbbell,
  zap: Zap,
  soup: Soup,
  salad: Salad,
  cake: CakeSlice,
  croissant: Croissant,
  candy: Candy,
  drink: CupSoda,
  coffee: Coffee,
  fish: Fish,
  drumstick: Drumstick,
  beef: Beef,
  flame: Flame,
  carrot: Carrot,
  wheat: Wheat,
  wheatOff: WheatOff,
  pizza: Pizza,
  party: PartyPopper,
  snowflake: Snowflake,
  pot: CookingPot,
  tag: Tag,
} satisfies Record<string, LucideIcon>;

export type LabelIconKey = keyof typeof LABEL_ICONS;

/**
 * The first entry with a word that the label contains gives the icon. The words are the start
 * of German words in lowercase: "vegetar" finds "vegetarisch" and "Vegetarier". The words
 * with "ohne", "frei" and "arm" come first: "fleischfrei" is no meat.
 */
const WORDS: readonly (readonly [readonly string[], LabelIconKey])[] = [
  [["fleischfrei", "ohne fleisch"], "leaf"],
  [["glutenfrei", "ohne gluten", "low carb", "lowcarb"], "wheatOff"],
  [["eiweißarm", "eiweissarm", "proteinarm"], "tag"],
  [["süßkartoffel", "gemüse"], "carrot"],
  [["vegan"], "vegan"],
  [["vegetar", "veggie", "fleischlos"], "leaf"],
  [["eiweiß", "eiweiss", "protein"], "dumbbell"],
  [["schnell", "fix", "einfach"], "zap"],
  [["suppe", "eintopf"], "soup"],
  [["salat"], "salad"],
  [["kuchen", "backen", "gebäck", "torte"], "cake"],
  [["brot", "brötchen", "frühstück"], "croissant"],
  [["dessert", "nachtisch", "süß", "suess"], "candy"],
  [["getränk", "smoothie", "drink"], "drink"],
  [["kaffee", "tee"], "coffee"],
  [["fisch", "lachs", "meeresfrüchte"], "fish"],
  [["hähnchen", "huhn", "geflügel", "pute"], "drumstick"],
  [["fleisch", "rind", "schwein", "grill"], "beef"],
  [["scharf", "chili"], "flame"],
  [["getreide", "vollkorn"], "wheat"],
  [["pizza", "pasta", "nudel", "italien"], "pizza"],
  [["party", "gäste", "feier"], "party"],
  [["vorrat", "einfrieren", "meal prep", "mealprep"], "snowflake"],
  [["hauptgericht", "mittag", "abend", "kochen"], "pot"],
];

/**
 * The icon of a label as a key of `LABEL_ICONS`, for example "leaf" for "vegetarisch". "tag"
 * for an unknown label. Use it as `LABEL_ICONS[labelIcon(label)]`.
 */
export function labelIcon(label: string): LabelIconKey {
  const text = label.toLocaleLowerCase("de");
  return WORDS.find(([words]) => words.some((word) => text.includes(word)))?.[1] ?? "tag";
}
