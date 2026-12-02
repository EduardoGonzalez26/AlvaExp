/** Images the client can replace from /admin. Same path, same format. */
export const EDITABLE_IMAGES = [
  {path: "public/images/cards/whyPartner-1-KHQJf0Gq3RA.jpg", label: "Inicio · Por qué Alva · tarjeta 1"},
  {path: "public/images/cards/whyPartner-2-d0_1CoAsDR0.jpg", label: "Inicio · Por qué Alva · tarjeta 2"},
  {path: "public/images/cards/whyPartner-3-4kjtbC-wMHs.jpg", label: "Inicio · Por qué Alva · tarjeta 3"},
  {path: "public/images/cards/whyPartner-4-Qx7A7SChpnI.jpg", label: "Inicio · Por qué Alva · tarjeta 4"},
  {path: "public/images/cards/marketMeaning-1-9WbOh_pKouQ.jpg", label: "Por qué Latinoamérica · tarjeta 1"},
  {path: "public/images/cards/marketMeaning-2-M35xxKGb_tA.jpg", label: "Por qué Latinoamérica · tarjeta 2"},
  {path: "public/images/cards/marketMeaning-3-564b23YHayc.jpg", label: "Por qué Latinoamérica · tarjeta 3"},
  {path: "public/images/cards/marketMeaning-4-zIPj4oVYWnY.jpg", label: "Por qué Latinoamérica · tarjeta 4"},
  {path: "public/images/teams/pexels-6804081.jpg", label: "Panel de cierre · foto 1"},
  {path: "public/images/teams/pexels-6804071.jpg", label: "Panel de cierre · foto 2"},
  {path: "public/images/teams/pexels-7988742.jpg", label: "Panel de cierre · foto 3"}
] as const;

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/**
 * Team photos are stored at public/images/team/<id>.jpg. The id pattern must
 * stay in sync with TEAM_MEMBER_ID_PATTERN in src/content/team.ts; the .jpg
 * extension is mandatory because the upload validates JPEG magic bytes only.
 */
export const TEAM_PHOTO_PATH_PATTERN =
  /^public\/images\/team\/[a-z0-9][a-z0-9-]{1,39}\.jpg$/;

export function isTeamPhotoPath(path: string): boolean {
  return TEAM_PHOTO_PATH_PATTERN.test(path);
}
