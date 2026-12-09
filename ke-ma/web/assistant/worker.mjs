import { DurableObject } from 'cloudflare:workers';
import content from '../content/site.json' with { type: 'json' };
import { createAssistant } from './core.mjs';
import { askFreeModels, hasFreeModelKey } from './free-models.mjs';
import { readLimits, reserve, setupQuota } from './quota.mjs';

export class AcademicQuota extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    setupQuota(ctx.storage.sql);
  }

  admit(client) {
    return this.ctx.storage.transactionSync(() => reserve(
      this.ctx.storage.sql,
      Date.now(),
      client,
      readLimits(this.env),
    ));
  }
}

const handle = createAssistant({
  content,
  askModel: askFreeModels,
  modelConfigured: hasFreeModelKey,
  reserveQuota: (env, client) => env.ACADEMIC_QUOTA.getByName('public-academic-assistant').admit(client),
});

export default { fetch: handle };
