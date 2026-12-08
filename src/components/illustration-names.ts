/** Názvy ilustrací ze src/components/Illustration.astro (sdílí je i schéma obsahu). */
export const illustrationNames = [
  'brightness',
  'cap',
  'atmosphere',
  'data',
  'deorbit',
  'sign',
  'count',
  'help',
  'volunteer',
  'media',
  'share',
] as const;
export type IllustrationName = (typeof illustrationNames)[number];
