import 'server-only';
import type { Sql } from 'postgres';
import { APPROVED_SETTINGS_BY_KEY } from '../domain/settingsManifest';
import type { SaveSettingsInput } from '../schemas/settingsInput';

const localeFor = (scope: string) => (scope === 'site_cic' ? 'vi' : scope === 'site_english' ? 'en' : 'enjicad');

export async function saveSystemSettings(input: SaveSettingsInput, actorId: number, sql: Sql) {
  for (const change of input.changes) {
    const definition = APPROVED_SETTINGS_BY_KEY.get(change.key);
    const locale = localeFor(change.scopeId);
    if (!definition || !definition.scopes.includes(locale)) {
      throw new Error('Cấu hình không thuộc danh sách được phép.');
    }
    const result =
      change.scopeId === 'site_english'
        ? await sql`UPDATE cic_config SET value_en=${change.value} WHERE lower(btrim(name))=${change.key}`
        : change.scopeId === 'site_cic'
        ? await sql`UPDATE cic_config SET value=${change.value} WHERE lower(btrim(name))=${change.key}`
        : await sql`UPDATE cic_config_enjicad SET value=${change.value} WHERE lower(btrim(name))=${change.key}`;
    if (result.count === 0) {
      if (change.scopeId === 'site_enjicad') {
        await sql`
          INSERT INTO cic_config_enjicad (name, title, value, published, ordering)
          VALUES (${change.key}, ${change.key}, ${change.value}, true, ${definition.ordering})
        `;
      } else if (change.scopeId === 'site_english') {
        await sql`
          INSERT INTO cic_config (name, title, title_en, value, value_en, published, ordering)
          VALUES (${change.key}, ${change.key}, ${change.key}, ${change.value}, ${change.value}, true, ${definition.ordering})
        `;
      } else {
        await sql`
          INSERT INTO cic_config (name, title, title_en, value, value_en, published, ordering)
          VALUES (${change.key}, ${change.key}, ${change.key}, ${change.value}, '', true, ${definition.ordering})
        `;
      }
    }
  }
  if (!input.branches) return;
  const { workspace, items } = input.branches;
  const ids = items.map((item) => Number(item.id)).filter((id) => Number.isSafeInteger(id) && id > 0);
  if (ids.length) await sql`DELETE FROM cic_branches WHERE workspace=${workspace} AND id NOT IN ${sql(ids)}`;
  else await sql`DELETE FROM cic_branches WHERE workspace=${workspace}`;
  for (const branch of items) {
    const id = Number(branch.id);
    const row = {
      workspace,
      code: branch.code,
      name: branch.name,
      address: branch.address,
      phone: branch.phone || null,
      email: branch.email || null,
      fax: branch.fax || null,
      working_hours: branch.workingHours || null,
      map_embed_url: branch.mapEmbedUrl || null,
      map_search_query: branch.mapSearchQuery || null,
      is_head_office: branch.isHeadOffice,
      published: branch.published,
      ordering: branch.ordering,
      updated_by: actorId,
      updated_at: new Date(),
    };
    if (Number.isSafeInteger(id) && id > 0) {
      const result = await sql`UPDATE cic_branches SET ${sql(row)} WHERE id=${id} AND workspace=${workspace}`;
      if (result.count !== 1) throw new Error('Chi nhánh không còn tồn tại.');
    } else {
      await sql`INSERT INTO cic_branches ${sql({ ...row, created_by: actorId })}`;
    }
  }
}
