import type { AnimationState } from './types';

type AtlasSet = {
  base?: string;
  ascended?: string;
  legendary?: string;
};

export interface RosebudAtlasFrame {
  src: string;
  row: number;
  column: number;
  columns: number;
  rows: number;
}

const asset = (id: string) => `https://storage.googleapis.com/rosebud_assets_storage/${id}.webp`;

/**
 * Rosebud sprite atlases used by the 54-unit roster.
 *
 * Every atlas is treated as a 4-column x 4-row sheet:
 * row 0 = idle, row 1 = walk, row 2 = attack (also used for abilities),
 * row 3 = death.
 * Units without a matching asset keep their existing local sprite.
 *
 * Levels 1-2 use the base atlas, levels 3-4 use Ascended, and level 5 uses
 * Legendary. Where a form has not been generated, the previous available
 * form is used without changing any gameplay progression or stats.
 */
export const ROSEBUD_CHARACTER_ATLASES: Record<string, AtlasSet> = {
  bramble_deadeye: {
    base: asset('2c86cf4c-e762-45f2-ad1d-b051bd1b4b85'),
    ascended: asset('85769ae6-2477-4971-bbcc-49a0eeb36a14'),
    legendary: asset('7501d08e-384e-4c6a-a70f-1bd9defbfaed'),
  },
  grudgecleaver: {
    base: asset('335ea9bb-ea03-4b32-8548-95a024c9406c'),
    ascended: asset('5fed02ad-b33b-419f-91e6-46ab705ab08b'),
    legendary: asset('e4699cbb-ddef-45d7-b266-44ac1673d5d9'),
  },
  gloamclaw: {
    base: asset('8d430551-5bbd-49e2-b8e7-3e06614e37e1'),
    ascended: asset('d79ba50a-dbd5-4d1a-a878-87f7446ced9e'),
    legendary: asset('3e39fb77-982e-457c-a4f2-719628e51ad8'),
  },
  cinderwing: {
    ascended: asset('96bf53c7-e847-42cd-9dfa-e628cc518c29'),
    legendary: asset('a81a55d0-9277-4e71-8c25-b1ba58f79bc2'),
  },
  mosswall_colossus: {
    ascended: asset('bcef9ff4-a9d2-4f2f-8a6d-2106b670151d'),
    legendary: asset('2be99d42-1aac-472a-b193-bbb33f2a8441'),
  },
  forkflame: {
    base: asset('c9fe7112-5ede-4ee1-a009-8883a7e28e3f'),
    ascended: asset('3542547c-d184-45eb-8e56-935b532be2d4'),
    legendary: asset('d856be07-f812-44ec-935e-c5e95264f534'),
  },
  bubblebrine: {
    base: asset('59ae5697-6ae9-4ff0-bb2c-efe0e58ace6a'),
    ascended: asset('4246d5a1-bc2d-4ccd-afbd-c09802d49229'),
    legendary: asset('02fae8a9-d4b9-43f2-880c-5451e15b197d'),
  },
  starshield_squire: {
    base: asset('2d8c8524-b9fb-412b-a4bd-29ff735e6026'),
    ascended: asset('be281a44-3466-44f0-bb4a-39fa06112602'),
    legendary: asset('d4429f3c-504b-4db2-b5c7-ff8fe69557bd'),
  },
  astral_sage: {
    base: asset('0a0f578c-60cf-4e52-80a0-e7fc237575f4'),
    ascended: asset('5b75ada6-4996-48ff-bbc5-c3daff610e6b'),
    legendary: asset('ecab548f-495e-4ec2-8303-4266f7a5d6df'),
  },
  puffcap_sage: {
    base: asset('e0029554-2694-4385-b561-06c71d1ca869'),
    ascended: asset('680264ab-f818-44a3-8c41-43bd453bd4ca'),
    legendary: asset('cadffdb4-1a5d-4706-b1cc-2ae02f4ea587'),
  },
  bonechop: {
    base: asset('d2faebec-e36c-4fb2-935c-9b6cd80b16b5'),
    ascended: asset('635d60d3-45d7-439a-9cb0-ef2095769d99'),
    legendary: asset('1f99fdec-c059-45f8-a0d2-ef0d7e051a1f'),
  },
  treasure_maw: {
    ascended: asset('a6e1f232-8410-47b8-812b-f24fea847388'),
    legendary: asset('dca16860-79b5-4151-b435-f77894a52519'),
  },
  shellblade_ronin: {
    base: asset('c3c8f53a-d558-4701-9b70-30308825a55a'),
    ascended: asset('4bbd9270-fc1f-48b6-a89a-49f06666cbeb'),
    legendary: asset('c46b62cb-b3b2-43be-95d9-70e7d31f0ae0'),
  },
  dirgebone_minstrel: {
    base: asset('679d2484-e4d2-4ead-b127-a17d0b4c846e'),
    ascended: asset('a8901ad0-843d-428a-b388-ceae8e886b50'),
    legendary: asset('9635c7ca-ec69-4a45-a6aa-a44a03dc29be'),
  },
  mossstring_bard: {
    base: asset('61ab970d-e68c-44aa-a805-132819ee7739'),
    ascended: asset('81033f81-7baf-442e-92f8-c98302424127'),
    legendary: asset('850abc7f-5592-483e-aac2-a46c7e44c6a5'),
  },
  flickerflint: {
    base: asset('53261338-2d2c-42fd-84be-3ad934311203'),
    ascended: asset('8635fcb8-542f-4d18-8aaf-195d405f6af5'),
    legendary: asset('1037ba99-039f-4e61-80ff-bccc25421003'),
  },
  vialwing: {
    base: asset('0782648f-f0e7-45bf-a58c-3ca810d9470b'),
    ascended: asset('447795c5-2d35-40e2-adb1-b7c1f79fbbee'),
    legendary: asset('546084ab-0620-49ff-98e4-71d78f5f1852'),
  },
  lanternwisp: {
    base: asset('8995f7d8-7f2f-4a6d-8f32-10691d7d83d2'),
    ascended: asset('6fa76c6e-938a-4367-9b59-a35da359ec03'),
    legendary: asset('5497a9a5-b7c9-4fb2-8b17-8248b3541d18'),
  },
  prismatic_bastion: {
    base: asset('231d4387-bb0c-40b8-8e6b-d3210986027f'),
    ascended: asset('0eb51a89-10bc-43c3-bc4c-4f9e4051ef67'),
    legendary: asset('06f84b24-0be6-4440-9838-20dbd4ed78dc'),
  },
  needlecrest: {
    base: asset('82dad05b-1547-484f-8d4f-5b4816d415b4'),
    ascended: asset('83d57f7d-2a45-4eb8-982c-9707144f4e5c'),
    legendary: asset('86ed024f-b453-4d9f-b589-1c5fffa991df'),
  },
  dreadtentacle_corsair: {
    ascended: asset('77ec42fa-4371-497d-b91a-ca2ad03a2d0a'),
    legendary: asset('534b857a-4238-466a-a1bf-a786b7d13a47'),
  },
  moonmuffin_arcanist: {
    base: asset('872779b4-9b7f-4688-883c-9d30d84e0867'),
    ascended: asset('b0c4e16b-1c1f-4527-9e43-9adcfc8fcd7d'),
    legendary: asset('6f924277-ac51-49b0-ad14-6225a67aaec8'),
  },
  cactus_calamity: {
    ascended: asset('eb55a2cc-ab7c-4900-8324-c1bc5ebbe565'),
    legendary: asset('886247d5-0d63-4832-9b05-b563c8d6befe'),
  },
  foxglint: {
    base: asset('7152f653-663b-4d2a-a3d3-1d5204d1f5b2'),
    ascended: asset('58f1cee0-53af-4741-8a9b-5b2e9d4baac9'),
    legendary: asset('7eab6a24-8abf-4a39-9d4a-b9151f454c0f'),
  },
  logmaw_brute: {
    ascended: asset('3a7179e6-e9b7-485d-9233-c3718339b4e3'),
    legendary: asset('408fca96-b60b-4e8c-ba4c-9f5ca1953f08'),
  },
  coral_oracle: {
    base: asset('af4aa844-24bc-46c1-b127-7370cda368b8'),
    ascended: asset('352eddae-4ba4-4ee1-9a6f-5b2dfee5f440'),
    legendary: asset('04054c37-2f74-47b8-916d-774b0d6be849'),
  },
  deepglow_drifter: {
    ascended: asset('217bf80f-207c-4c52-b0c1-5704a006b5fa'),
    legendary: asset('776add5c-b8e9-4e38-9360-5dcd89722ae0'),
  },
  gutterstar: {
    base: asset('69277246-b4b0-4240-9a1d-97b7548b5da4'),
    ascended: asset('d4ef879c-be52-43d7-94f4-05ff029da9c6'),
    legendary: asset('7bf355ac-d043-4ca0-9af1-8a205bab1bd2'),
  },
  azure_ramguard: {
    base: asset('985ce21d-0c06-4b86-8343-79a839d57220'),
    ascended: asset('cc56bc78-704f-4483-b1d1-2677aa335f2e'),
    legendary: asset('c4feee71-5fb5-4837-878e-fd620589498b'),
  },
  frostpan_chef: {
    base: asset('e5d45646-4cf9-43be-99a9-9b3fdc4d8b06'),
    ascended: asset('ccc56656-14f4-4ea8-a948-3e2dbf281bad'),
    legendary: asset('a334ecaa-5226-44b9-aafb-e1c4b2b59901'),
  },
  cinderkip: {
    base: asset('219625d2-d036-4564-a192-9b67799c45a0'),
    ascended: asset('e3866b70-0ada-4a59-94cc-485a4218a8a7'),
    legendary: asset('7780c45a-ee75-4c11-8a3d-1a5bf5f6b80f'),
  },
  cogshot_hedgeguard: {
    ascended: asset('8d79dd23-5766-4ea1-85da-2dc46e1f4227'),
    legendary: asset('509c9826-3868-4947-acdc-8d750ceb0397'),
  },
  satchel_slink: {
    base: asset('85322ac1-0307-4a47-99c7-49f0e9ae8352'),
    ascended: asset('7693b1e6-f706-46f8-96f9-c86dacde9f77'),
    legendary: asset('578c7172-8ea4-46d2-b5ba-e96c72744419'),
  },
  solbloom_keeper: {
    base: asset('6972d788-5670-443a-a3d5-2943e203daa3'),
    ascended: asset('5aed6e2a-e69d-4c13-92b1-859f4c169064'),
    legendary: asset('cdba8585-c2bd-4d79-94da-ecbdbaf61f04'),
  },
  gloamstone_gargoyle: {
    base: asset('c28cf574-0130-46b7-84a1-2d7c46283110'),
    ascended: asset('4b445f04-7145-4461-85a9-cfa08a496bc3'),
    legendary: asset('3dcc8d4f-d2bb-4723-a240-20948045092f'),
  },
  queen_hexara: {
    ascended: asset('83d57f7d-2a45-4eb8-982c-9707144f4e5c'),
    legendary: asset('86ed024f-b453-4d9f-b589-1c5fffa991df'),
  },
  skillet_snarl: {
    base: asset('f27a4fd0-63ce-4f87-983a-1494439e0727'),
    ascended: asset('704010f4-2f6e-45ac-b1c9-8f299ebe4413'),
    legendary: asset('adc20ff8-134c-449a-b295-9aa047cb31ec'),
  },
  tickbeak: {
    base: asset('6d3ecc20-e554-4ad7-81b4-40a43366ce1a'),
    ascended: asset('7e80e6c9-def3-4fcb-9e73-0ce11b48c652'),
    legendary: asset('0933834d-e983-440b-a339-fc6ad0736184'),
  },
  sunspit_drake: {
    ascended: asset('96bf53c7-e847-42cd-9dfa-e628cc518c29'),
    legendary: asset('a81a55d0-9277-4e71-8c25-b1ba58f79bc2'),
  },
  hollow_reaper: {
    base: asset('0bbbceb4-3dd6-4d49-863a-6972a733c0ae'),
    ascended: asset('c3623a37-cc16-49a5-ba98-b285f4a3afc8'),
    legendary: asset('4279ecbd-2d0e-4f55-9980-f89571eb26cf'),
  },
  azure_geode: {
    base: asset('ee0db3fe-be2c-40bc-bf72-bdbfb573ec7e'),
    ascended: asset('43384d86-f508-43bf-8b8a-f64a380a6d5c'),
    legendary: asset('25a7d98e-4011-42cd-a80b-aaf06c737eb5'),
  },
  thricefang: {
    ascended: asset('533d6826-cae0-4ca6-b12b-8c8c5eb0e4a6'),
    legendary: asset('1bed81b9-3de7-4c20-a25d-5bff62935353'),
  },
  jinxle: {
    ascended: asset('2611f377-b3aa-4eba-88ea-19c9d47566e2'),
    legendary: asset('48751f76-0fdc-4945-96a8-d9d076c3b2f2'),
  },
  capguard_knight: {
    base: asset('dda9fb43-0ba5-42f9-9a45-2e9a5926e6b5'),
    ascended: asset('73865430-be0f-4f48-bbf8-59c0167c329d'),
    legendary: asset('de22c64d-62eb-44b0-86fa-70d0a4023f7f'),
  },
  lunaloom: {
    base: asset('f979b102-8d11-48d7-8612-24d0c3e85394'),
    ascended: asset('2b07b769-7884-41d7-b8bf-c92b02666535'),
    legendary: asset('e3aef378-b570-49d8-8c1d-83bc38c4173f'),
  },
  harvest_husk: {
    ascended: asset('ea04941f-9e71-4f9f-aac3-23cda2b4133f'),
    legendary: asset('7a6d8c1b-dbcb-46ff-b852-b78fbb3b5820'),
  },
  gelgrit: {
    ascended: asset('51b7df0a-c121-4b05-be09-1428f06f5953'),
    legendary: asset('73b472c1-9650-43fe-8a39-4b9e4221f583'),
  },
  ironcrest_ronin: {
    base: asset('39bd8533-f57d-45b8-82f5-5c509ace664e'),
    ascended: asset('f6e5f8b5-6b91-4470-8341-1b3e563d7d0a'),
    legendary: asset('18974cf3-6c14-4c91-8653-54649ff339e1'),
  },
  bog_crown: {
    ascended: asset('218029ce-3e64-42a9-818c-c42888c253ae'),
    legendary: asset('aef11ee1-d3a7-4df7-a275-74e65f7f661d'),
  },
};

const ROW_FOR_STATE: Partial<Record<AnimationState, number>> = {
  idle: 0,
  walk: 1,
  attack: 2,
  ability: 2,
  death: 3,
};

export function getRosebudAtlasFrame(
  characterId: string,
  evolutionLevel: number,
  state: AnimationState,
  elapsedSeconds: number,
  actionDuration: number,
  deathProgress?: number
): RosebudAtlasFrame | null {
  const row = ROW_FOR_STATE[state];
  if (row === undefined) return null;

  const atlases = ROSEBUD_CHARACTER_ATLASES[characterId];
  if (!atlases) return null;

  const level = Math.max(1, Math.min(5, Math.round(evolutionLevel)));
  const src =
    level >= 5
      ? atlases.legendary
      : level >= 3
        ? atlases.ascended ?? atlases.base
        : atlases.base;

  if (!src) return null;

  const elapsed = Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0);
  let column: number;

  if (state === 'idle' || state === 'walk') {
    // Deliberately restrained playback: avoid the rapid slideshow effect.
    const frameDurationMs = state === 'idle' ? 280 : 180;
    column = Math.floor((elapsed * 1000) / frameDurationMs) % 4;
  } else if (state === 'death') {
    // Death is a one-shot sequence. Hold the final frame after it completes.
    const progress = Math.max(0, Math.min(1, deathProgress ?? 1));
    column = Math.min(3, Math.floor(progress * 4));
  } else {
    // Attack and ability share the third atlas row and play once per action.
    const duration = Math.max(0.12, Number.isFinite(actionDuration) ? actionDuration : 0.42);
    const progress = Math.max(0, Math.min(0.999, elapsed / duration));
    column = Math.min(3, Math.floor(progress * 4));
  }

  return { src, row, column, columns: 4, rows: 4 };
}
