/**
 * Auto-generated from /public/assets/arkana-approved-unit-art/manifest.json.
 * Contains exact transparent PNG sprite-strip metadata for ALL 30 active roster units
 * mapped 1-to-1 to the 24 approved ARKANA character designs:
 * - 20 three-form units (Lv.1 Base Form, Lv.2 Upgrade 1, Lv.3 Upgrade 2)
 * - 4 single-form units (authentic single-form art preserved across Lv.1–Lv.3 with no fake recolours)
 */

export type ApprovedAnimKey = 'idle' | 'walk' | 'run' | 'attack' | 'special' | 'hit' | 'defeat';

export interface ApprovedStripMeta {
  src: string;
  frameCount: number;
  frameW: number;
  frameH: number;
  anchorX: number;
  anchorY: number;
}

export interface ApprovedVfxMeta {
  src: string;
  frameW: number;
  frameH: number;
  anchorX: number;
  anchorY: number;
}

export interface ApprovedFormMeta {
  animations: Partial<Record<ApprovedAnimKey, ApprovedStripMeta>>;
  vfxAttack?: ApprovedVfxMeta;
  vfxSpecial?: ApprovedVfxMeta;
}

export interface ApprovedUnitSpriteEntry {
  rosterId: string;
  approvedUnitKey: string;
  approvedName: string;
  formCount: 1 | 3;
  localHeight: number;
  forms: Record<1 | 2 | 3, ApprovedFormMeta>;
}

export const APPROVED_MAPPED_SPRITES: Record<string, ApprovedUnitSpriteEntry> = {
  "nano_medic": {
    "rosterId": "nano_medic",
    "approvedUnitKey": "01_forest_guardian",
    "approvedName": "Forest Guardian",
    "formCount": 3,
    "localHeight": 46.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/base/idle.png",
            "frameCount": 5,
            "frameW": 80,
            "frameH": 79,
            "anchorX": 40,
            "anchorY": 77
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/base/walk.png",
            "frameCount": 8,
            "frameW": 54,
            "frameH": 65,
            "anchorX": 26,
            "anchorY": 63
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/base/run.png",
            "frameCount": 7,
            "frameW": 108,
            "frameH": 67,
            "anchorX": 38,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/base/attack.png",
            "frameCount": 6,
            "frameW": 100,
            "frameH": 67,
            "anchorX": 39,
            "anchorY": 65
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/base/hit.png",
            "frameCount": 3,
            "frameW": 90,
            "frameH": 67,
            "anchorX": 49,
            "anchorY": 65
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/base/defeat.png",
            "frameCount": 5,
            "frameW": 104,
            "frameH": 67,
            "anchorX": 49,
            "anchorY": 65
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 79,
            "frameH": 80,
            "anchorX": 39,
            "anchorY": 78
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 55,
            "frameH": 66,
            "anchorX": 27,
            "anchorY": 64
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 105,
            "frameH": 66,
            "anchorX": 35,
            "anchorY": 64
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 82,
            "frameH": 68,
            "anchorX": 39,
            "anchorY": 66
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 74,
            "frameH": 63,
            "anchorX": 35,
            "anchorY": 61
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 104,
            "frameH": 67,
            "anchorX": 48,
            "anchorY": 65
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 83,
            "frameH": 86,
            "anchorX": 42,
            "anchorY": 84
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 56,
            "frameH": 67,
            "anchorX": 27,
            "anchorY": 65
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 104,
            "frameH": 67,
            "anchorX": 35,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_2/attack.png",
            "frameCount": 5,
            "frameW": 88,
            "frameH": 72,
            "anchorX": 45,
            "anchorY": 70
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_2/hit.png",
            "frameCount": 3,
            "frameW": 91,
            "frameH": 69,
            "anchorX": 49,
            "anchorY": 67
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/01_forest_guardian/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 102,
            "frameH": 66,
            "anchorX": 47,
            "anchorY": 64
          }
        }
      }
    }
  },
  "volt_turret": {
    "rosterId": "volt_turret",
    "approvedUnitKey": "02_bombardier",
    "approvedName": "Bombardier",
    "formCount": 3,
    "localHeight": 46,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/base/idle.png",
            "frameCount": 5,
            "frameW": 71,
            "frameH": 65,
            "anchorX": 33,
            "anchorY": 63
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/base/walk.png",
            "frameCount": 8,
            "frameW": 53,
            "frameH": 56,
            "anchorX": 25,
            "anchorY": 54
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/base/run.png",
            "frameCount": 7,
            "frameW": 104,
            "frameH": 65,
            "anchorX": 36,
            "anchorY": 63
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/base/attack.png",
            "frameCount": 6,
            "frameW": 86,
            "frameH": 70,
            "anchorX": 45,
            "anchorY": 68
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/base/hit.png",
            "frameCount": 3,
            "frameW": 86,
            "frameH": 63,
            "anchorX": 33,
            "anchorY": 61
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/base/defeat.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 63,
            "anchorX": 51,
            "anchorY": 61
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 71,
            "frameH": 65,
            "anchorX": 33,
            "anchorY": 63
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 52,
            "frameH": 57,
            "anchorX": 24,
            "anchorY": 55
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 104,
            "frameH": 65,
            "anchorX": 35,
            "anchorY": 63
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 88,
            "frameH": 71,
            "anchorX": 46,
            "anchorY": 69
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 66,
            "frameH": 58,
            "anchorX": 32,
            "anchorY": 56
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 62,
            "anchorX": 52,
            "anchorY": 60
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 74,
            "frameH": 67,
            "anchorX": 35,
            "anchorY": 65
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 53,
            "frameH": 59,
            "anchorX": 25,
            "anchorY": 57
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 106,
            "frameH": 66,
            "anchorX": 36,
            "anchorY": 64
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_2/attack.png",
            "frameCount": 5,
            "frameW": 98,
            "frameH": 72,
            "anchorX": 49,
            "anchorY": 70
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_2/hit.png",
            "frameCount": 3,
            "frameW": 87,
            "frameH": 65,
            "anchorX": 34,
            "anchorY": 63
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/02_bombardier/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 100,
            "frameH": 60,
            "anchorX": 52,
            "anchorY": 58
          }
        }
      }
    }
  },
  "skybow": {
    "rosterId": "skybow",
    "approvedUnitKey": "03_frost_archer",
    "approvedName": "Frost Archer",
    "formCount": 3,
    "localHeight": 46.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/base/idle.png",
            "frameCount": 5,
            "frameW": 72,
            "frameH": 76,
            "anchorX": 36,
            "anchorY": 74
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/base/walk.png",
            "frameCount": 8,
            "frameW": 52,
            "frameH": 59,
            "anchorX": 26,
            "anchorY": 57
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/base/run.png",
            "frameCount": 7,
            "frameW": 102,
            "frameH": 66,
            "anchorX": 34,
            "anchorY": 64
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/base/attack.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 57,
            "anchorX": 50,
            "anchorY": 55
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/base/hit.png",
            "frameCount": 3,
            "frameW": 92,
            "frameH": 64,
            "anchorX": 38,
            "anchorY": 62
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/base/defeat.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 56,
            "anchorX": 46,
            "anchorY": 54
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 72,
            "frameH": 76,
            "anchorX": 36,
            "anchorY": 74
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 53,
            "frameH": 58,
            "anchorX": 26,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 103,
            "frameH": 66,
            "anchorX": 34,
            "anchorY": 64
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_1/attack.png",
            "frameCount": 5,
            "frameW": 96,
            "frameH": 65,
            "anchorX": 50,
            "anchorY": 63
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 69,
            "frameH": 57,
            "anchorX": 33,
            "anchorY": 55
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 100,
            "frameH": 63,
            "anchorX": 51,
            "anchorY": 61
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 72,
            "frameH": 77,
            "anchorX": 36,
            "anchorY": 75
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 54,
            "frameH": 60,
            "anchorX": 26,
            "anchorY": 58
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 103,
            "frameH": 71,
            "anchorX": 33,
            "anchorY": 69
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_2/attack.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 69,
            "anchorX": 47,
            "anchorY": 67
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_2/hit.png",
            "frameCount": 3,
            "frameW": 80,
            "frameH": 65,
            "anchorX": 39,
            "anchorY": 63
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/03_frost_archer/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 103,
            "frameH": 67,
            "anchorX": 54,
            "anchorY": 65
          }
        }
      }
    }
  },
  "moss_golem": {
    "rosterId": "moss_golem",
    "approvedUnitKey": "batch01_02_crystal_golem",
    "approvedName": "Crystal Golem",
    "formCount": 3,
    "localHeight": 50,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_02_crystal_golem/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_02_crystal_golem/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_02_crystal_golem/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "scrap_imp": {
    "rosterId": "scrap_imp",
    "approvedUnitKey": "05_shadow_assassin_05",
    "approvedName": "Shadow Assassin",
    "formCount": 3,
    "localHeight": 42.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/base/idle.png",
            "frameCount": 5,
            "frameW": 63,
            "frameH": 70,
            "anchorX": 32,
            "anchorY": 68
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/base/walk.png",
            "frameCount": 8,
            "frameW": 52,
            "frameH": 58,
            "anchorX": 26,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/base/run.png",
            "frameCount": 7,
            "frameW": 71,
            "frameH": 64,
            "anchorX": 33,
            "anchorY": 62
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/base/attack.png",
            "frameCount": 6,
            "frameW": 72,
            "frameH": 65,
            "anchorX": 34,
            "anchorY": 63
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/base/hit.png",
            "frameCount": 4,
            "frameW": 63,
            "frameH": 57,
            "anchorX": 31,
            "anchorY": 55
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/base/defeat.png",
            "frameCount": 5,
            "frameW": 100,
            "frameH": 69,
            "anchorX": 56,
            "anchorY": 67
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 62,
            "frameH": 70,
            "anchorX": 31,
            "anchorY": 68
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 51,
            "frameH": 58,
            "anchorX": 26,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 71,
            "frameH": 64,
            "anchorX": 33,
            "anchorY": 62
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 74,
            "frameH": 70,
            "anchorX": 36,
            "anchorY": 68
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 63,
            "frameH": 57,
            "anchorX": 31,
            "anchorY": 55
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 108,
            "frameH": 66,
            "anchorX": 62,
            "anchorY": 64
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 67,
            "frameH": 75,
            "anchorX": 32,
            "anchorY": 73
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 51,
            "frameH": 60,
            "anchorX": 25,
            "anchorY": 58
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 105,
            "frameH": 67,
            "anchorX": 36,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_2/attack.png",
            "frameCount": 6,
            "frameW": 73,
            "frameH": 72,
            "anchorX": 33,
            "anchorY": 70
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 66,
            "frameH": 57,
            "anchorX": 32,
            "anchorY": 55
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/05_shadow_assassin_05/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 108,
            "frameH": 71,
            "anchorX": 59,
            "anchorY": 69
          }
        }
      }
    }
  },
  "blazeling": {
    "rosterId": "blazeling",
    "approvedUnitKey": "batch02_09_gravity_mage",
    "approvedName": "Gravity Mage",
    "formCount": 3,
    "localHeight": 46.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_09_gravity_mage/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_09_gravity_mage/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_09_gravity_mage/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "gel_hopper": {
    "rosterId": "gel_hopper",
    "approvedUnitKey": "07_dire_wolf",
    "approvedName": "Dire Wolf",
    "formCount": 3,
    "localHeight": 42,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/base/idle.png",
            "frameCount": 5,
            "frameW": 80,
            "frameH": 64,
            "anchorX": 40,
            "anchorY": 62
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/base/walk.png",
            "frameCount": 8,
            "frameW": 59,
            "frameH": 54,
            "anchorX": 28,
            "anchorY": 52
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/base/run.png",
            "frameCount": 7,
            "frameW": 70,
            "frameH": 61,
            "anchorX": 33,
            "anchorY": 59
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/base/attack.png",
            "frameCount": 6,
            "frameW": 68,
            "frameH": 59,
            "anchorX": 34,
            "anchorY": 57
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/base/hit.png",
            "frameCount": 4,
            "frameW": 77,
            "frameH": 55,
            "anchorX": 38,
            "anchorY": 53
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/base/defeat.png",
            "frameCount": 5,
            "frameW": 96,
            "frameH": 58,
            "anchorX": 56,
            "anchorY": 56
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 80,
            "frameH": 63,
            "anchorX": 40,
            "anchorY": 61
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 60,
            "frameH": 55,
            "anchorX": 29,
            "anchorY": 53
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 69,
            "frameH": 63,
            "anchorX": 34,
            "anchorY": 61
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 69,
            "frameH": 59,
            "anchorX": 34,
            "anchorY": 57
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 77,
            "frameH": 55,
            "anchorX": 38,
            "anchorY": 53
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 97,
            "frameH": 59,
            "anchorX": 56,
            "anchorY": 57
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 81,
            "frameH": 66,
            "anchorX": 40,
            "anchorY": 64
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 60,
            "frameH": 56,
            "anchorX": 29,
            "anchorY": 54
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 68,
            "frameH": 62,
            "anchorX": 34,
            "anchorY": 60
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_2/attack.png",
            "frameCount": 6,
            "frameW": 70,
            "frameH": 59,
            "anchorX": 35,
            "anchorY": 57
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 81,
            "frameH": 58,
            "anchorX": 40,
            "anchorY": 56
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/07_dire_wolf/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 102,
            "frameH": 60,
            "anchorX": 59,
            "anchorY": 58
          }
        }
      }
    }
  },
  "ember_drake": {
    "rosterId": "ember_drake",
    "approvedUnitKey": "08_frost_giant",
    "approvedName": "Frost Giant",
    "formCount": 3,
    "localHeight": 55,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/base/idle.png",
            "frameCount": 5,
            "frameW": 65,
            "frameH": 72,
            "anchorX": 32,
            "anchorY": 70
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/base/walk.png",
            "frameCount": 8,
            "frameW": 48,
            "frameH": 63,
            "anchorX": 25,
            "anchorY": 61
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/base/run.png",
            "frameCount": 7,
            "frameW": 95,
            "frameH": 71,
            "anchorX": 35,
            "anchorY": 69
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/base/attack.png",
            "frameCount": 7,
            "frameW": 121,
            "frameH": 60,
            "anchorX": 54,
            "anchorY": 58
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/base/hit.png",
            "frameCount": 4,
            "frameW": 64,
            "frameH": 60,
            "anchorX": 32,
            "anchorY": 58
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/base/defeat.png",
            "frameCount": 5,
            "frameW": 94,
            "frameH": 63,
            "anchorX": 52,
            "anchorY": 61
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 66,
            "frameH": 75,
            "anchorX": 33,
            "anchorY": 73
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 49,
            "frameH": 64,
            "anchorX": 25,
            "anchorY": 62
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 93,
            "frameH": 71,
            "anchorX": 35,
            "anchorY": 69
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_1/attack.png",
            "frameCount": 8,
            "frameW": 74,
            "frameH": 62,
            "anchorX": 34,
            "anchorY": 60
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 62,
            "frameH": 61,
            "anchorX": 31,
            "anchorY": 59
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 62,
            "anchorX": 53,
            "anchorY": 60
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 70,
            "frameH": 76,
            "anchorX": 35,
            "anchorY": 74
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 56,
            "frameH": 65,
            "anchorX": 26,
            "anchorY": 63
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 95,
            "frameH": 71,
            "anchorX": 35,
            "anchorY": 69
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_2/attack.png",
            "frameCount": 8,
            "frameW": 74,
            "frameH": 62,
            "anchorX": 34,
            "anchorY": 60
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 63,
            "frameH": 61,
            "anchorX": 32,
            "anchorY": 59
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/08_frost_giant/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 97,
            "frameH": 62,
            "anchorX": 53,
            "anchorY": 60
          }
        }
      }
    }
  },
  "dread_reaver": {
    "rosterId": "dread_reaver",
    "approvedUnitKey": "batch02_11_soul_harvester",
    "approvedName": "Soul Harvester",
    "formCount": 3,
    "localHeight": 47,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_11_soul_harvester/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_11_soul_harvester/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_11_soul_harvester/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "pulse_drone": {
    "rosterId": "pulse_drone",
    "approvedUnitKey": "10_shadow_assassin_10",
    "approvedName": "Nightblade Assassin",
    "formCount": 3,
    "localHeight": 44,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/base/idle.png",
            "frameCount": 5,
            "frameW": 64,
            "frameH": 68,
            "anchorX": 33,
            "anchorY": 66
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/base/walk.png",
            "frameCount": 8,
            "frameW": 54,
            "frameH": 58,
            "anchorX": 28,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/base/run.png",
            "frameCount": 7,
            "frameW": 91,
            "frameH": 63,
            "anchorX": 34,
            "anchorY": 61
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/base/attack.png",
            "frameCount": 6,
            "frameW": 114,
            "frameH": 55,
            "anchorX": 39,
            "anchorY": 53
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/base/hit.png",
            "frameCount": 4,
            "frameW": 64,
            "frameH": 57,
            "anchorX": 33,
            "anchorY": 55
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/base/defeat.png",
            "frameCount": 5,
            "frameW": 95,
            "frameH": 59,
            "anchorX": 51,
            "anchorY": 57
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 65,
            "frameH": 68,
            "anchorX": 34,
            "anchorY": 66
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 54,
            "frameH": 58,
            "anchorX": 28,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 69,
            "frameH": 63,
            "anchorX": 33,
            "anchorY": 61
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 112,
            "frameH": 55,
            "anchorX": 40,
            "anchorY": 53
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 63,
            "frameH": 57,
            "anchorX": 32,
            "anchorY": 55
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 97,
            "frameH": 59,
            "anchorX": 52,
            "anchorY": 57
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 64,
            "frameH": 69,
            "anchorX": 33,
            "anchorY": 67
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 55,
            "frameH": 58,
            "anchorX": 28,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 67,
            "frameH": 63,
            "anchorX": 32,
            "anchorY": 61
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_2/attack.png",
            "frameCount": 6,
            "frameW": 91,
            "frameH": 60,
            "anchorX": 42,
            "anchorY": 58
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 64,
            "frameH": 58,
            "anchorX": 33,
            "anchorY": 56
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/10_shadow_assassin_10/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 99,
            "frameH": 59,
            "anchorX": 54,
            "anchorY": 57
          }
        }
      }
    }
  },
  "stoneguard": {
    "rosterId": "stoneguard",
    "approvedUnitKey": "11_orc_warrior",
    "approvedName": "Orc Warrior",
    "formCount": 3,
    "localHeight": 49,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/base/idle.png",
            "frameCount": 5,
            "frameW": 65,
            "frameH": 70,
            "anchorX": 35,
            "anchorY": 68
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/base/walk.png",
            "frameCount": 8,
            "frameW": 54,
            "frameH": 57,
            "anchorX": 28,
            "anchorY": 55
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/base/run.png",
            "frameCount": 7,
            "frameW": 93,
            "frameH": 65,
            "anchorX": 35,
            "anchorY": 63
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/base/attack.png",
            "frameCount": 7,
            "frameW": 90,
            "frameH": 65,
            "anchorX": 38,
            "anchorY": 63
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/base/hit.png",
            "frameCount": 4,
            "frameW": 64,
            "frameH": 58,
            "anchorX": 33,
            "anchorY": 56
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/base/defeat.png",
            "frameCount": 5,
            "frameW": 99,
            "frameH": 57,
            "anchorX": 56,
            "anchorY": 55
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 66,
            "frameH": 70,
            "anchorX": 35,
            "anchorY": 68
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 55,
            "frameH": 57,
            "anchorX": 29,
            "anchorY": 55
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 98,
            "frameH": 65,
            "anchorX": 36,
            "anchorY": 63
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_1/attack.png",
            "frameCount": 7,
            "frameW": 88,
            "frameH": 65,
            "anchorX": 37,
            "anchorY": 63
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 64,
            "frameH": 58,
            "anchorX": 33,
            "anchorY": 56
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 101,
            "frameH": 58,
            "anchorX": 56,
            "anchorY": 56
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 71,
            "frameH": 71,
            "anchorX": 37,
            "anchorY": 69
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 56,
            "frameH": 57,
            "anchorX": 29,
            "anchorY": 55
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 94,
            "frameH": 65,
            "anchorX": 35,
            "anchorY": 63
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_2/attack.png",
            "frameCount": 7,
            "frameW": 95,
            "frameH": 66,
            "anchorX": 45,
            "anchorY": 64
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 66,
            "frameH": 58,
            "anchorX": 34,
            "anchorY": 56
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/11_orc_warrior/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 103,
            "frameH": 59,
            "anchorX": 58,
            "anchorY": 57
          }
        }
      }
    }
  },
  "obsidian_brute": {
    "rosterId": "obsidian_brute",
    "approvedUnitKey": "12_ogre_brute",
    "approvedName": "Ogre Brute",
    "formCount": 3,
    "localHeight": 52,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/base/idle.png",
            "frameCount": 5,
            "frameW": 68,
            "frameH": 71,
            "anchorX": 34,
            "anchorY": 69
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/base/walk.png",
            "frameCount": 8,
            "frameW": 52,
            "frameH": 60,
            "anchorX": 27,
            "anchorY": 58
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/base/run.png",
            "frameCount": 7,
            "frameW": 93,
            "frameH": 67,
            "anchorX": 35,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/base/attack.png",
            "frameCount": 6,
            "frameW": 149,
            "frameH": 75,
            "anchorX": 70,
            "anchorY": 73
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/base/hit.png",
            "frameCount": 4,
            "frameW": 65,
            "frameH": 59,
            "anchorX": 32,
            "anchorY": 57
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/base/defeat.png",
            "frameCount": 5,
            "frameW": 101,
            "frameH": 62,
            "anchorX": 54,
            "anchorY": 60
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 70,
            "frameH": 72,
            "anchorX": 36,
            "anchorY": 70
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 56,
            "frameH": 60,
            "anchorX": 29,
            "anchorY": 58
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 93,
            "frameH": 66,
            "anchorX": 35,
            "anchorY": 64
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 148,
            "frameH": 75,
            "anchorX": 70,
            "anchorY": 73
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_1/hit.png",
            "frameCount": 3,
            "frameW": 81,
            "frameH": 66,
            "anchorX": 45,
            "anchorY": 64
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 102,
            "frameH": 61,
            "anchorX": 55,
            "anchorY": 59
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 72,
            "frameH": 72,
            "anchorX": 36,
            "anchorY": 70
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 58,
            "frameH": 61,
            "anchorX": 30,
            "anchorY": 59
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 96,
            "frameH": 67,
            "anchorX": 36,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_2/attack.png",
            "frameCount": 6,
            "frameW": 149,
            "frameH": 75,
            "anchorX": 70,
            "anchorY": 73
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 68,
            "frameH": 60,
            "anchorX": 34,
            "anchorY": 58
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/12_ogre_brute/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 103,
            "frameH": 63,
            "anchorX": 56,
            "anchorY": 61
          }
        }
      }
    }
  },
  "rail_vanguard": {
    "rosterId": "rail_vanguard",
    "approvedUnitKey": "batch01_08_gravity_wizkid",
    "approvedName": "Gravity Wizkid",
    "formCount": 3,
    "localHeight": 47.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_08_gravity_wizkid/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_08_gravity_wizkid/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_08_gravity_wizkid/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "frost_wolf": {
    "rosterId": "frost_wolf",
    "approvedUnitKey": "14_frost_wolf",
    "approvedName": "Frost Wolf",
    "formCount": 3,
    "localHeight": 41,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/base/idle.png",
            "frameCount": 5,
            "frameW": 79,
            "frameH": 57,
            "anchorX": 42,
            "anchorY": 55
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/base/walk.png",
            "frameCount": 8,
            "frameW": 58,
            "frameH": 51,
            "anchorX": 30,
            "anchorY": 49
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/base/run.png",
            "frameCount": 7,
            "frameW": 96,
            "frameH": 63,
            "anchorX": 36,
            "anchorY": 61
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/base/attack.png",
            "frameCount": 7,
            "frameW": 83,
            "frameH": 69,
            "anchorX": 36,
            "anchorY": 67
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/base/hit.png",
            "frameCount": 4,
            "frameW": 74,
            "frameH": 53,
            "anchorX": 37,
            "anchorY": 51
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/base/defeat.png",
            "frameCount": 5,
            "frameW": 90,
            "frameH": 52,
            "anchorX": 47,
            "anchorY": 50
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 79,
            "frameH": 59,
            "anchorX": 42,
            "anchorY": 57
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 60,
            "frameH": 53,
            "anchorX": 31,
            "anchorY": 51
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 98,
            "frameH": 64,
            "anchorX": 35,
            "anchorY": 62
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_1/attack.png",
            "frameCount": 7,
            "frameW": 81,
            "frameH": 69,
            "anchorX": 35,
            "anchorY": 67
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_1/hit.png",
            "frameCount": 3,
            "frameW": 85,
            "frameH": 61,
            "anchorX": 43,
            "anchorY": 59
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 93,
            "frameH": 53,
            "anchorX": 49,
            "anchorY": 51
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 80,
            "frameH": 62,
            "anchorX": 42,
            "anchorY": 60
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 60,
            "frameH": 55,
            "anchorX": 31,
            "anchorY": 53
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 96,
            "frameH": 65,
            "anchorX": 35,
            "anchorY": 63
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_2/attack.png",
            "frameCount": 7,
            "frameW": 77,
            "frameH": 68,
            "anchorX": 37,
            "anchorY": 66
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_2/hit.png",
            "frameCount": 3,
            "frameW": 86,
            "frameH": 63,
            "anchorX": 44,
            "anchorY": 61
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/14_frost_wolf/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 98,
            "frameH": 58,
            "anchorX": 53,
            "anchorY": 56
          }
        }
      }
    }
  },
  "sunblade": {
    "rosterId": "sunblade",
    "approvedUnitKey": "15_dark_paladin",
    "approvedName": "Dark Paladin",
    "formCount": 3,
    "localHeight": 49.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/idle.png",
            "frameCount": 5,
            "frameW": 65,
            "frameH": 66,
            "anchorX": 34,
            "anchorY": 64
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/walk.png",
            "frameCount": 8,
            "frameW": 52,
            "frameH": 58,
            "anchorX": 29,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/run.png",
            "frameCount": 7,
            "frameW": 87,
            "frameH": 62,
            "anchorX": 35,
            "anchorY": 60
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/attack.png",
            "frameCount": 6,
            "frameW": 100,
            "frameH": 65,
            "anchorX": 49,
            "anchorY": 63
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/special.png",
            "frameCount": 4,
            "frameW": 84,
            "frameH": 82,
            "anchorX": 42,
            "anchorY": 80
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/hit.png",
            "frameCount": 4,
            "frameW": 59,
            "frameH": 53,
            "anchorX": 32,
            "anchorY": 51
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/base/defeat.png",
            "frameCount": 5,
            "frameW": 110,
            "frameH": 62,
            "anchorX": 56,
            "anchorY": 60
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 69,
            "frameH": 70,
            "anchorX": 35,
            "anchorY": 68
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 57,
            "frameH": 58,
            "anchorX": 31,
            "anchorY": 56
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/run.png",
            "frameCount": 7,
            "frameW": 91,
            "frameH": 64,
            "anchorX": 36,
            "anchorY": 62
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/attack.png",
            "frameCount": 7,
            "frameW": 60,
            "frameH": 70,
            "anchorX": 31,
            "anchorY": 68
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/special.png",
            "frameCount": 7,
            "frameW": 74,
            "frameH": 96,
            "anchorX": 37,
            "anchorY": 94
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/hit.png",
            "frameCount": 4,
            "frameW": 63,
            "frameH": 56,
            "anchorX": 34,
            "anchorY": 54
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 113,
            "frameH": 63,
            "anchorX": 55,
            "anchorY": 61
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 74,
            "frameH": 78,
            "anchorX": 38,
            "anchorY": 76
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 56,
            "frameH": 63,
            "anchorX": 31,
            "anchorY": 61
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/run.png",
            "frameCount": 7,
            "frameW": 94,
            "frameH": 64,
            "anchorX": 38,
            "anchorY": 62
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/attack.png",
            "frameCount": 7,
            "frameW": 76,
            "frameH": 68,
            "anchorX": 46,
            "anchorY": 66
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/special.png",
            "frameCount": 4,
            "frameW": 84,
            "frameH": 82,
            "anchorX": 39,
            "anchorY": 80
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/hit.png",
            "frameCount": 3,
            "frameW": 79,
            "frameH": 64,
            "anchorX": 41,
            "anchorY": 62
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/15_dark_paladin/upgrade_2/defeat.png",
            "frameCount": 6,
            "frameW": 85,
            "frameH": 68,
            "anchorX": 39,
            "anchorY": 66
          }
        }
      }
    }
  },
  "plague_thrower": {
    "rosterId": "plague_thrower",
    "approvedUnitKey": "batch02_13_bombardier_goblin",
    "approvedName": "Bombardier Goblin",
    "formCount": 3,
    "localHeight": 45,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_13_bombardier_goblin/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_13_bombardier_goblin/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_13_bombardier_goblin/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "thorn_weaver": {
    "rosterId": "thorn_weaver",
    "approvedUnitKey": "batch02_15_vine_snapdragon",
    "approvedName": "Vine Snapdragon",
    "formCount": 3,
    "localHeight": 46.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_15_vine_snapdragon/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_15_vine_snapdragon/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_15_vine_snapdragon/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "aegis_bot": {
    "rosterId": "aegis_bot",
    "approvedUnitKey": "batch02_10_terraturtle",
    "approvedName": "Terraturtle",
    "formCount": 3,
    "localHeight": 48.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_10_terraturtle/base/idle.png",
            "frameCount": 1,
            "frameW": 151,
            "frameH": 130,
            "anchorX": 76,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_10_terraturtle/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_10_terraturtle/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "valkyr_lancer": {
    "rosterId": "valkyr_lancer",
    "approvedUnitKey": "batch02_16_wind_sprite",
    "approvedName": "Wind Sprite",
    "formCount": 3,
    "localHeight": 45.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_16_wind_sprite/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_16_wind_sprite/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_16_wind_sprite/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "hex_caller": {
    "rosterId": "hex_caller",
    "approvedUnitKey": "20_necromancer",
    "approvedName": "Necromancer",
    "formCount": 3,
    "localHeight": 46.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/idle.png",
            "frameCount": 5,
            "frameW": 65,
            "frameH": 66,
            "anchorX": 32,
            "anchorY": 64
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/walk.png",
            "frameCount": 8,
            "frameW": 51,
            "frameH": 61,
            "anchorX": 27,
            "anchorY": 59
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/run.png",
            "frameCount": 6,
            "frameW": 81,
            "frameH": 67,
            "anchorX": 39,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/attack.png",
            "frameCount": 6,
            "frameW": 63,
            "frameH": 58,
            "anchorX": 30,
            "anchorY": 56
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/special.png",
            "frameCount": 4,
            "frameW": 57,
            "frameH": 59,
            "anchorX": 29,
            "anchorY": 57
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/hit.png",
            "frameCount": 4,
            "frameW": 59,
            "frameH": 59,
            "anchorX": 30,
            "anchorY": 57
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/defeat.png",
            "frameCount": 5,
            "frameW": 96,
            "frameH": 70,
            "anchorX": 52,
            "anchorY": 68
          }
        },
        "vfxAttack": {
          "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/vfx_attack.png",
          "frameW": 74,
          "frameH": 54,
          "anchorX": 41,
          "anchorY": 52
        },
        "vfxSpecial": {
          "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/base/vfx_special.png",
          "frameW": 169,
          "frameH": 74,
          "anchorX": 86,
          "anchorY": 72
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/idle.png",
            "frameCount": 5,
            "frameW": 88,
            "frameH": 68,
            "anchorX": 56,
            "anchorY": 66
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/walk.png",
            "frameCount": 8,
            "frameW": 52,
            "frameH": 61,
            "anchorX": 27,
            "anchorY": 59
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/run.png",
            "frameCount": 6,
            "frameW": 82,
            "frameH": 67,
            "anchorX": 39,
            "anchorY": 65
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/attack.png",
            "frameCount": 6,
            "frameW": 70,
            "frameH": 59,
            "anchorX": 31,
            "anchorY": 57
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/special.png",
            "frameCount": 4,
            "frameW": 58,
            "frameH": 58,
            "anchorX": 30,
            "anchorY": 56
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/hit.png",
            "frameCount": 3,
            "frameW": 92,
            "frameH": 66,
            "anchorX": 37,
            "anchorY": 64
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/defeat.png",
            "frameCount": 5,
            "frameW": 96,
            "frameH": 69,
            "anchorX": 51,
            "anchorY": 67
          }
        },
        "vfxAttack": {
          "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/vfx_attack.png",
          "frameW": 70,
          "frameH": 56,
          "anchorX": 37,
          "anchorY": 54
        },
        "vfxSpecial": {
          "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_1/vfx_special.png",
          "frameW": 168,
          "frameH": 75,
          "anchorX": 85,
          "anchorY": 73
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/idle.png",
            "frameCount": 5,
            "frameW": 90,
            "frameH": 71,
            "anchorX": 57,
            "anchorY": 69
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/walk.png",
            "frameCount": 8,
            "frameW": 63,
            "frameH": 63,
            "anchorX": 38,
            "anchorY": 61
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/run.png",
            "frameCount": 6,
            "frameW": 89,
            "frameH": 68,
            "anchorX": 47,
            "anchorY": 66
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/attack.png",
            "frameCount": 6,
            "frameW": 73,
            "frameH": 60,
            "anchorX": 32,
            "anchorY": 58
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/special.png",
            "frameCount": 4,
            "frameW": 71,
            "frameH": 60,
            "anchorX": 43,
            "anchorY": 58
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/hit.png",
            "frameCount": 4,
            "frameW": 73,
            "frameH": 61,
            "anchorX": 43,
            "anchorY": 59
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/defeat.png",
            "frameCount": 5,
            "frameW": 98,
            "frameH": 73,
            "anchorX": 51,
            "anchorY": 71
          }
        },
        "vfxAttack": {
          "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/vfx_attack.png",
          "frameW": 68,
          "frameH": 63,
          "anchorX": 34,
          "anchorY": 61
        },
        "vfxSpecial": {
          "src": "/assets/arkana-approved-unit-art/frames/20_necromancer/upgrade_2/vfx_special.png",
          "frameW": 173,
          "frameH": 75,
          "anchorX": 88,
          "anchorY": 73
        }
      }
    }
  },
  "cinder_fiend": {
    "rosterId": "cinder_fiend",
    "approvedUnitKey": "batch02_14_mirage_djinn",
    "approvedName": "Mirage Djinn",
    "formCount": 3,
    "localHeight": 48,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_14_mirage_djinn/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_14_mirage_djinn/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_14_mirage_djinn/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "mech_striker": {
    "rosterId": "mech_striker",
    "approvedUnitKey": "22_bombardier_legacy",
    "approvedName": "Master Bombardier",
    "formCount": 1,
    "localHeight": 48,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/idle.png",
            "frameCount": 6,
            "frameW": 107,
            "frameH": 108,
            "anchorX": 52,
            "anchorY": 106
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/walk.png",
            "frameCount": 8,
            "frameW": 83,
            "frameH": 97,
            "anchorX": 43,
            "anchorY": 95
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/run.png",
            "frameCount": 8,
            "frameW": 181,
            "frameH": 101,
            "anchorX": 62,
            "anchorY": 99
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/attack.png",
            "frameCount": 6,
            "frameW": 119,
            "frameH": 97,
            "anchorX": 53,
            "anchorY": 95
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/hit.png",
            "frameCount": 3,
            "frameW": 193,
            "frameH": 105,
            "anchorX": 71,
            "anchorY": 103
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/defeat.png",
            "frameCount": 6,
            "frameW": 120,
            "frameH": 88,
            "anchorX": 56,
            "anchorY": 86
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/special.png",
            "frameCount": 7,
            "frameW": 125,
            "frameH": 124,
            "anchorX": 47,
            "anchorY": 122
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/idle.png",
            "frameCount": 6,
            "frameW": 107,
            "frameH": 108,
            "anchorX": 52,
            "anchorY": 106
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/walk.png",
            "frameCount": 8,
            "frameW": 83,
            "frameH": 97,
            "anchorX": 43,
            "anchorY": 95
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/run.png",
            "frameCount": 8,
            "frameW": 181,
            "frameH": 101,
            "anchorX": 62,
            "anchorY": 99
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/attack.png",
            "frameCount": 6,
            "frameW": 119,
            "frameH": 97,
            "anchorX": 53,
            "anchorY": 95
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/hit.png",
            "frameCount": 3,
            "frameW": 193,
            "frameH": 105,
            "anchorX": 71,
            "anchorY": 103
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/defeat.png",
            "frameCount": 6,
            "frameW": 120,
            "frameH": 88,
            "anchorX": 56,
            "anchorY": 86
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/special.png",
            "frameCount": 7,
            "frameW": 125,
            "frameH": 124,
            "anchorX": 47,
            "anchorY": 122
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/idle.png",
            "frameCount": 6,
            "frameW": 107,
            "frameH": 108,
            "anchorX": 52,
            "anchorY": 106
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/walk.png",
            "frameCount": 8,
            "frameW": 83,
            "frameH": 97,
            "anchorX": 43,
            "anchorY": 95
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/run.png",
            "frameCount": 8,
            "frameW": 181,
            "frameH": 101,
            "anchorX": 62,
            "anchorY": 99
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/attack.png",
            "frameCount": 6,
            "frameW": 119,
            "frameH": 97,
            "anchorX": 53,
            "anchorY": 95
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/hit.png",
            "frameCount": 3,
            "frameW": 193,
            "frameH": 105,
            "anchorX": 71,
            "anchorY": 103
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/defeat.png",
            "frameCount": 6,
            "frameW": 120,
            "frameH": 88,
            "anchorX": 56,
            "anchorY": 86
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/22_bombardier_legacy/single_form/special.png",
            "frameCount": 7,
            "frameW": 125,
            "frameH": 124,
            "anchorX": 47,
            "anchorY": 122
          }
        }
      }
    }
  },
  "sylph_mender": {
    "rosterId": "sylph_mender",
    "approvedUnitKey": "batch01_07_mushroom_druid",
    "approvedName": "Mushroom Druid",
    "formCount": 3,
    "localHeight": 47,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_07_mushroom_druid/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_07_mushroom_druid/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_07_mushroom_druid/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "storm_wasp": {
    "rosterId": "storm_wasp",
    "approvedUnitKey": "24_soul_archer",
    "approvedName": "Soul Archer",
    "formCount": 1,
    "localHeight": 46,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/idle.png",
            "frameCount": 6,
            "frameW": 110,
            "frameH": 126,
            "anchorX": 54,
            "anchorY": 124
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/walk.png",
            "frameCount": 8,
            "frameW": 91,
            "frameH": 105,
            "anchorX": 46,
            "anchorY": 103
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/run.png",
            "frameCount": 8,
            "frameW": 98,
            "frameH": 98,
            "anchorX": 50,
            "anchorY": 96
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/attack.png",
            "frameCount": 7,
            "frameW": 101,
            "frameH": 106,
            "anchorX": 47,
            "anchorY": 104
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/hit.png",
            "frameCount": 4,
            "frameW": 107,
            "frameH": 97,
            "anchorX": 46,
            "anchorY": 95
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/defeat.png",
            "frameCount": 6,
            "frameW": 128,
            "frameH": 97,
            "anchorX": 69,
            "anchorY": 95
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/special.png",
            "frameCount": 7,
            "frameW": 119,
            "frameH": 118,
            "anchorX": 58,
            "anchorY": 116
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/idle.png",
            "frameCount": 6,
            "frameW": 110,
            "frameH": 126,
            "anchorX": 54,
            "anchorY": 124
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/walk.png",
            "frameCount": 8,
            "frameW": 91,
            "frameH": 105,
            "anchorX": 46,
            "anchorY": 103
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/run.png",
            "frameCount": 8,
            "frameW": 98,
            "frameH": 98,
            "anchorX": 50,
            "anchorY": 96
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/attack.png",
            "frameCount": 7,
            "frameW": 101,
            "frameH": 106,
            "anchorX": 47,
            "anchorY": 104
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/hit.png",
            "frameCount": 4,
            "frameW": 107,
            "frameH": 97,
            "anchorX": 46,
            "anchorY": 95
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/defeat.png",
            "frameCount": 6,
            "frameW": 128,
            "frameH": 97,
            "anchorX": 69,
            "anchorY": 95
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/special.png",
            "frameCount": 7,
            "frameW": 119,
            "frameH": 118,
            "anchorX": 58,
            "anchorY": 116
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/idle.png",
            "frameCount": 6,
            "frameW": 110,
            "frameH": 126,
            "anchorX": 54,
            "anchorY": 124
          },
          "walk": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/walk.png",
            "frameCount": 8,
            "frameW": 91,
            "frameH": 105,
            "anchorX": 46,
            "anchorY": 103
          },
          "run": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/run.png",
            "frameCount": 8,
            "frameW": 98,
            "frameH": 98,
            "anchorX": 50,
            "anchorY": 96
          },
          "attack": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/attack.png",
            "frameCount": 7,
            "frameW": 101,
            "frameH": 106,
            "anchorX": 47,
            "anchorY": 104
          },
          "hit": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/hit.png",
            "frameCount": 4,
            "frameW": 107,
            "frameH": 97,
            "anchorX": 46,
            "anchorY": 95
          },
          "defeat": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/defeat.png",
            "frameCount": 6,
            "frameW": 128,
            "frameH": 97,
            "anchorX": 69,
            "anchorY": 95
          },
          "special": {
            "src": "/assets/arkana-approved-unit-art/frames/24_soul_archer/single_form/special.png",
            "frameCount": 7,
            "frameW": 119,
            "frameH": 118,
            "anchorX": 58,
            "anchorY": 116
          }
        }
      }
    }
  },
  "echo_whisper_bat": {
    "rosterId": "echo_whisper_bat",
    "approvedUnitKey": "batch01_01_echo_whisper_bat",
    "approvedName": "Echo Whisper Bat",
    "formCount": 3,
    "localHeight": 45,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_01_echo_whisper_bat/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_01_echo_whisper_bat/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_01_echo_whisper_bat/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "river_otter_mystic": {
    "rosterId": "river_otter_mystic",
    "approvedUnitKey": "batch01_03_river_otter_mystic",
    "approvedName": "River Otter Mystic",
    "formCount": 3,
    "localHeight": 46,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_03_river_otter_mystic/base/idle.png",
            "frameCount": 1,
            "frameW": 152,
            "frameH": 126,
            "anchorX": 76,
            "anchorY": 122
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_03_river_otter_mystic/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_03_river_otter_mystic/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "sandstorm_scorpion": {
    "rosterId": "sandstorm_scorpion",
    "approvedUnitKey": "batch01_04_sandstorm_scorpion",
    "approvedName": "Sandstorm Scorpion",
    "formCount": 3,
    "localHeight": 45,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_04_sandstorm_scorpion/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_04_sandstorm_scorpion/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_04_sandstorm_scorpion/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "spikeshell_ranger": {
    "rosterId": "spikeshell_ranger",
    "approvedUnitKey": "batch01_05_spikeshell_ranger",
    "approvedName": "Spikeshell Ranger",
    "formCount": 3,
    "localHeight": 46,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_05_spikeshell_ranger/base/idle.png",
            "frameCount": 1,
            "frameW": 140,
            "frameH": 126,
            "anchorX": 70,
            "anchorY": 122
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_05_spikeshell_ranger/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_05_spikeshell_ranger/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "clockwork_jester": {
    "rosterId": "clockwork_jester",
    "approvedUnitKey": "batch01_06_clockwork_jester",
    "approvedName": "Clockwork Jester",
    "formCount": 3,
    "localHeight": 46.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_06_clockwork_jester/base/idle.png",
            "frameCount": 1,
            "frameW": 156,
            "frameH": 130,
            "anchorX": 78,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_06_clockwork_jester/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch01_06_clockwork_jester/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  },
  "chrono_pixie": {
    "rosterId": "chrono_pixie",
    "approvedUnitKey": "batch02_12_chrono_pixie",
    "approvedName": "Chrono Pixie",
    "formCount": 3,
    "localHeight": 44.5,
    "forms": {
      "1": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_12_chrono_pixie/base/idle.png",
            "frameCount": 1,
            "frameW": 153,
            "frameH": 130,
            "anchorX": 77,
            "anchorY": 126
          }
        }
      },
      "2": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_12_chrono_pixie/upgrade_1/idle.png",
            "frameCount": 1,
            "frameW": 164,
            "frameH": 137,
            "anchorX": 82,
            "anchorY": 133
          }
        }
      },
      "3": {
        "animations": {
          "idle": {
            "src": "/assets/arkana-approved-unit-art/frames/batch02_12_chrono_pixie/upgrade_2/idle.png",
            "frameCount": 1,
            "frameW": 174,
            "frameH": 145,
            "anchorX": 87,
            "anchorY": 141
          }
        }
      }
    }
  }
};
