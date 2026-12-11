/**
 * Valores de configuración del simulador AERO-NOEL.
 *
 * Todos los números y colores que afectan a la lógica o al aspecto visual
 * se conservan con el mismo valor que en el archivo original.
 */

export const RNG_SEED = 7;

export const DEFAULT_DELTA_TIME = 0.016;

export const LOOP_LIMIT = 20000;

export const MOUNTAIN_COLLISION = true;

export const SHOW_TRAIL = false;

export const SPEEDS = {
  NORMAL: 4.5,
  LANDING: 2.5,
  RETURN: 8,
};

export const BATTERY = {
  INITIAL_A: 100,
  INITIAL_B: 85,
  DRAIN_BASE: 0.35,
  DRAIN_MOVING: 0.6,
  CRITICAL_RETURN: 18,
  HUD_HIGH: 40,
};

export const THRESHOLDS = {
  DELIVERY_RADIUS: 4.2,
  COLLISION_DISTANCE: 0.5,
  GROUND_ARMED_Z: 0.3,
  LOW_ALTITUDE: 0.3,
  OBSTACLE_WARN_DISTANCE: 3.5,
  TRAIL_MAX_POINTS: 1200,
  CRASH_DESCENT_SPEED: 9,
};

export const FOG_DENSITY = 0.003;

export const SNOW = {
  COUNT: 2200,
  AREA: 220,
  HEIGHT: 60,
  SIZE: 1.1,
};

export const SMOKE = {
  PUFFS: 24,
  SIZE: 2.2,
  OPACITY: 0.38,
};

export const CAMERA = {
  FOV: 55,
  NEAR: 0.1,
  FAR: 900,
  FOLLOW_RADIUS: 34,
  FREE_RADIUS: 95,
  MIN_RADIUS: 8,
  MAX_RADIUS: 160,
  THETA: 0.7,
  PHI: 1.1,
  MIN_PHI: 0.15,
  MAX_PHI: 1.5,
  ZOOM_STEP: 0.1,
  FREE_TARGET_X: 25,
  FREE_TARGET_Y: 3,
  FREE_TARGET_Z: 8,
  FOLLOW_SMOOTHING: 3,
};

export const EXPOSURE = {
  VALUES: [1.05, 1.4, 0.8],
  DEFAULT: 1.05,
};

export const HUD = {
  BATTERY_OK: '#3ddc84',
  BATTERY_WARN: '#ffd23f',
  BATTERY_LOW: '#ff4d5e',
  OBSTACLE_WARN: '#ff6b7a',
  EMPTY: '—',
  IN_FLIGHT_ALTITUDE: 0.2,
  NO_OBSTACLE: 99,
};

export const COLORS = {
  SKY_FOG: 0xc6d8f3,
  SUN_GLOW: 0xffd9a0,
  MOON_HALO: 0xfff0c8,
  MOON_TEXTURE: 0xfff4d6,
  MOON_LIGHT: 0xfff0d8,
  HEMI_SKY: 0xbcd4ff,
  HEMI_GROUND: 0xe4ecf8,
  RIM_LIGHT: 0x9fb8ff,
  WHITE: 0xffffff,
  BLACK: 0x111111,
  SANTA_RED: 0xd62839,
  DELIVERY_GREEN: 0x3ddc84,
  GIFT_GREEN: 0x188a4a,
  GIFT_BLUE: 0x3da5ff,
  STAR_YELLOW: 0xffd23f,
  TREE_GREEN: 0x0f5a30,
  SNOW_WHITE: 0xf4f8ff,
  TRUNK_BROWN: 0x4a2f1b,
  CARROT_ORANGE: 0xff8a1f,
  ROCK_BLUE: 0x6674a3,
  ROCK_GRAY: 0x6d7690,
  ROCK_SNOW: 0xeef3ff,
  GROUND_BLUE: 0xcfdcff,
  FOUNDATION_GRAY: 0x6a6f82,
  ROOF_BROWN: 0x4a2c2c,
  SNOW_TRIM: 0xf2f6ff,
  CHIMNEY_BROWN: 0x7a2c28,
  WINDOW_WHITE: 0xeeeeee,
  DOOR_GREEN: 0x146b3a,
  WINDOW_LIGHT: 0xffb347,
  WINDOW_EMISSIVE: 0xffa030,
  WINDOW_FRAME: 0xf4f6fa,
  WINDOW_GLOW: 0xffa84a,
  LAMP_GLOW: 0xffc46b,
  LAMP_CORE: 0xfff0c0,
  SMOKE_GRAY: 0x7f8aa6,
  BIRD_DARK: 0x2c3550,
  HELIPAD_BLUE: 0x4b5678,
  HELIPAD_RED: 0xd62839,
  HELIPAD_WHITE: 0xfdfdff,
  ENV_TOP: 0x3f6fc0,
  ENV_MID: 0xcfe0f7,
  ENV_HORIZON: 0xf4efe8,
  ENV_BOTTOM: 0xe8eef8,
  ENV_SUN: 0xffecbe,
  LIGHT_RED: 0xff2a3d,
  LIGHT_AMBER: 0xffc933,
  LIGHT_BLUE: 0x3da5ff,
  POLE_DARK: 0x2b2f3a,
  BULB_LIGHT: 0xffe2a8,
  PATH_LAMP: 0xffc46b,
  TRAIL_ORANGE: 0xff7a1f,
  TRAIL_GLOW: 0xffb02e,
  CARBON: 0x1b1d26,
  LED_BLUE: 0x66ccff,
  NOSE_RED: 0xff3344,
  BEACON_YELLOW: 0xffd36b,
};

export const CHRISTMAS_LIGHT_COLORS = [
  COLORS.LIGHT_RED,
  COLORS.LIGHT_AMBER,
  COLORS.LIGHT_BLUE,
  COLORS.WHITE,
];

export const TREE_LAYERS = [
  { radius: 1.7, height: 3, y: 2.4 },
  { radius: 1.35, height: 2.6, y: 4.2 },
  { radius: 1, height: 2.3, y: 5.8 },
];
