import { readFile } from 'node:fs/promises';

const FEATURE_KEYS = ['hp','enemy_distance','enemy_visible','cover_available','ammo','under_fire','grenade_near'];

export class HybridAI {
  constructor(config, model) {
    if (JSON.stringify(model.features_in_order) !== JSON.stringify(FEATURE_KEYS) ||
        JSON.stringify(config.features_in_order) !== JSON.stringify(FEATURE_KEYS)) {
      throw new Error('Model feature order does not match expected v1.0 schema');
    }
    const n = FEATURE_KEYS.length;
    if (!Array.isArray(model.classes) || model.classes.length < 2 ||
        model.mean.length !== n || model.scale.length !== n ||
        model.coef.length !== model.classes.length || model.intercept.length !== model.classes.length ||
        model.coef.some(row => row.length !== n)) throw new Error('Invalid model dimensions');
    this.config = config;
    this.model = model;
  }

  static async fromFiles(configPath, modelPath) {
    const [config, model] = await Promise.all([
      readFile(configPath, 'utf8').then(JSON.parse),
      readFile(modelPath, 'utf8').then(JSON.parse)
    ]);
    return new HybridAI(config, model);
  }

  decide(state) {
    const x = FEATURE_KEYS.map(key => {
      const v = Number(state[key]);
      if (state[key] === undefined || state[key] === null || !Number.isFinite(v)) {
        throw new TypeError(`Missing or invalid bot state: ${key}`);
      }
      return v;
    });
    const [hp, distance, visible, cover, ammo, underFire, grenade] = x;
    if (hp < 0 || hp > 100 || distance < 0 || ammo < 0 ||
        [visible, cover, underFire, grenade].some(v => v !== 0 && v !== 1)) {
      throw new RangeError('Bot state outside expected training domain');
    }
    if (grenade === 1 || hp < this.config.hard_rules.retreat_hp_below) {
      return { action: 'RETREAT', source: 'safety_rule' };
    }
    if (ammo === 0) {
      return { action: underFire && cover ? 'COVER' : 'RELOAD', source: 'ammo_rule' };
    }
    const z = x.map((v, i) => (v - this.model.mean[i]) / this.model.scale[i]);
    const scores = this.model.coef.map((weights, j) =>
      weights.reduce((sum, w, i) => sum + w * z[i], this.model.intercept[j]));
    let best = 0;
    for (let j = 1; j < scores.length; j++) if (scores[j] > scores[best]) best = j;
    return { action: this.model.classes[best], source: 'ml_model' };
  }
}
