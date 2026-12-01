#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Clean-Slate VI/EN Unification Merger for PostgreSQL ETL (`export_sql.py`).

Merges English data from legacy MySQL `fs_*_en` tables directly into the
65 unified PostgreSQL tables (`*_en` translation columns on the 15 translatable
tables, `locale = 'en'` on `cic_contact`, and deduplicated `cic_products_images`
/ `cic_products_*_rel` junction rows).
"""

import logging
import os
import re

log = logging.getLogger("export_sql.unified_en_merger")

VI_DIACRITIC_RE = re.compile(
    r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]",
    re.IGNORECASE,
)

CATEGORY_SLUG_FIXES = {
    62: "construction",
    63: "transportation",
    64: "irrigation",
    65: "oil-and-gas",
    66: "environment",
    67: "mechanical-manufacturing",
    68: "education",
    69: "others",
    70: "military",
}

EVENT_EN_TO_VI_ID_MAP = {
    5: 5,
    7: 11,
    8: 15,
    9: 17,
    10: 19,
    11: 21,
    12: 22,
    13: 26,
    14: 27,
    15: 28,
    16: 29,
    17: 31,
    18: 33,
    19: 34,
    20: 37,
    21: 35,
}


def _fetch_mysql_dicts(mysql_connect, get_latin1_columns, fix_mislabeled_text, latin1_tables, table_name):
    """Fetch all rows from a MySQL table as a list of UTF-8 corrected dicts."""
    cnx = mysql_connect(table_name)
    plain_cur = cnx.cursor()
    mislabeled = get_latin1_columns(plain_cur, table_name) if table_name in latin1_tables else set()
    plain_cur.close()
    cur = cnx.cursor(dictionary=True)
    cur.execute(f"SELECT * FROM `{table_name}` ORDER BY id ASC")
    rows = []
    for raw in cur.fetchall():
        cleaned = {}
        for k, v in raw.items():
            cleaned[k] = fix_mislabeled_text(v, k, mislabeled)
        rows.append(cleaned)
    cur.close()
    cnx.close()
    return rows


def _norm_token(text):
    if not text:
        return ""
    return re.sub(r"[^a-z0-9]+", "", str(text).lower())


def _img_basename_key(img_path):
    if not img_path:
        return ""
    base = os.path.basename(str(img_path).strip())
    return re.sub(r"(_\d+)+(\.[a-z0-9]+)$", r"\2", base, flags=re.IGNORECASE).lower()


def _is_untranslated_vietnamese(title, vi_titles_lower):
    if not title:
        return True
    t = str(title).strip()
    if t.lower() in vi_titles_lower:
        return True
    vi_chars = len(VI_DIACRITIC_RE.findall(t))
    return vi_chars >= 2


def merge_taxonomies_and_config(sql_file, fetch_fn, coerce_value):
    """Merge product/news categories, product types, applications, brands, menus, config, business, services."""
    counts = {}

    # 1. cic_products_categories
    rows = fetch_fn("fs_products_categories_en")
    sql_file.write("-- Unified EN columns: cic_products_categories\n")
    for r in rows:
        cid = int(r["id"])
        alias_en = CATEGORY_SLUG_FIXES.get(cid, r.get("alias") or "")
        sql_file.write(
            f'UPDATE "cic_products_categories" SET '
            f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_products_categories")}, '
            f'"alias_en" = {coerce_value(alias_en, "varchar", "alias_en", "cic_products_categories")}, '
            f'"description_en" = {coerce_value(r.get("description") or r.get("summary"), "text", "description_en", "cic_products_categories")}, '
            f'"seo_title_en" = {coerce_value(r.get("seo_title"), "varchar", "seo_title_en", "cic_products_categories")}, '
            f'"seo_keyword_en" = {coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_products_categories")}, '
            f'"seo_description_en" = {coerce_value(r.get("seo_description"), "varchar", "seo_description_en", "cic_products_categories")} '
            f'WHERE "id" = {cid};\n'
        )
    sql_file.write(
        'UPDATE "cic_products_categories" SET "name_en" = \'Interior & Building Materials\', "alias_en" = \'interior-building-materials\' WHERE "id" = 80;\n'
        'UPDATE "cic_products_categories" SET "name_en" = \'Electric Power\', "alias_en" = \'electric-power\' WHERE "id" = 81;\n'
        'UPDATE "cic_products_categories" SET "name_en" = \'Mining & Minerals\', "alias_en" = \'mining-minerals\' WHERE "id" = 82;\n'
        'UPDATE "cic_products_categories" SET "name_en" = \'Office Solutions\', "alias_en" = \'office-solutions\' WHERE "id" = 83;\n'
        'UPDATE "cic_products_categories" SET "name_en" = \'Geophysics\', "alias_en" = \'geophysics\' WHERE "id" = 84;\n'
        'UPDATE "cic_products_categories" SET "name_en" = COALESCE(NULLIF("name_en", \'\'), "name"), '
        '"alias_en" = COALESCE(NULLIF("alias_en", \'\'), "alias") WHERE "name_en" IS NULL OR "alias_en" IS NULL;\n\n'
    )
    counts["cic_products_categories_en_merged"] = len(rows)

    # 2. cic_news_categories
    rows = fetch_fn("fs_news_categories_en")
    sql_file.write("-- Unified EN columns: cic_news_categories\n")
    for r in rows:
        cid = int(r["id"])
        sql_file.write(
            f'UPDATE "cic_news_categories" SET '
            f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_news_categories")}, '
            f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_news_categories")}, '
            f'"summary_en" = {coerce_value(r.get("summary"), "varchar", "summary_en", "cic_news_categories")}, '
            f'"seo_title_en" = {coerce_value(r.get("seo_title"), "varchar", "seo_title_en", "cic_news_categories")}, '
            f'"seo_keyword_en" = {coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_news_categories")}, '
            f'"seo_description_en" = {coerce_value(r.get("seo_description"), "varchar", "seo_description_en", "cic_news_categories")} '
            f'WHERE "id" = {cid};\n'
        )
    sql_file.write(
        'UPDATE "cic_news_categories" SET "name_en" = \'Internal News\', "alias_en" = \'internal-news\' '
        'WHERE "id" = 16 AND ("name_en" IS NULL OR "name_en" = \'\');\n'
        'UPDATE "cic_news_categories" SET "name_en" = COALESCE(NULLIF("name_en", \'\'), "name"), '
        '"alias_en" = COALESCE(NULLIF("alias_en", \'\'), "alias") WHERE "name_en" IS NULL OR "alias_en" IS NULL;\n\n'
    )
    counts["cic_news_categories_en_merged"] = len(rows)

    # 3. cic_products_types
    rows = fetch_fn("fs_products_types_en")
    sql_file.write("-- Unified EN columns: cic_products_types\n")
    for r in rows:
        tid = int(r["id"])
        sql_file.write(
            f'UPDATE "cic_products_types" SET '
            f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_products_types")}, '
            f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_products_types")}, '
            f'"description_en" = {coerce_value(r.get("description"), "text", "description_en", "cic_products_types")} '
            f'WHERE "id" = {tid};\n'
        )
    sql_file.write(
        'UPDATE "cic_products_types" SET "name_en" = COALESCE(NULLIF("name_en", \'\'), "name"), '
        '"alias_en" = COALESCE(NULLIF("alias_en", \'\'), "alias") WHERE "name_en" IS NULL OR "alias_en" IS NULL;\n\n'
    )
    counts["cic_products_types_en_merged"] = len(rows)

    # 4. cic_application (remap id=8 'Others' -> id=13 'Khác')
    rows = fetch_fn("fs_application_en")
    sql_file.write("-- Unified EN columns: cic_application (remap EN id=8 -> VI id=13)\n")
    for r in rows:
        aid = int(r["id"])
        target_id = 13 if aid == 8 else aid
        sql_file.write(
            f'UPDATE "cic_application" SET '
            f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_application")}, '
            f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_application")}, '
            f'"description_en" = {coerce_value(r.get("description"), "text", "description_en", "cic_application")} '
            f'WHERE "id" = {target_id};\n'
        )
    sql_file.write(
        'UPDATE "cic_application" SET "name_en" = \'Geotechnical & Foundation\', "alias_en" = \'geotechnical-foundation\' WHERE "id" = 8;\n'
        'UPDATE "cic_application" SET "name_en" = \'Oil & Gas Simulation\', "alias_en" = \'oil-gas-simulation\' WHERE "id" = 9;\n'
        'UPDATE "cic_application" SET "name_en" = \'Lab & Field Testing\', "alias_en" = \'lab-field-testing\' WHERE "id" = 12;\n'
        'UPDATE "cic_application" SET "name_en" = \'Interior Design\', "alias_en" = \'interior-design\' WHERE "id" = 14;\n'
        'UPDATE "cic_application" SET "name_en" = \'Electrical Testing\', "alias_en" = \'electrical-testing\' WHERE "id" = 15;\n'
        'UPDATE "cic_application" SET "name_en" = COALESCE(NULLIF("name_en", \'\'), "name"), '
        '"alias_en" = COALESCE(NULLIF("alias_en", \'\'), "alias") WHERE "name_en" IS NULL OR "alias_en" IS NULL;\n\n'
    )
    counts["cic_application_en_merged"] = len(rows)

    # 5. cic_manufactories
    rows = fetch_fn("fs_manufactories_en")
    sql_file.write("-- Unified EN columns: cic_manufactories\n")
    for r in rows:
        mid = int(r["id"])
        sql_file.write(
            f'UPDATE "cic_manufactories" SET '
            f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_manufactories")}, '
            f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_manufactories")}, '
            f'"description_en" = {coerce_value(r.get("description"), "text", "description_en", "cic_manufactories")} '
            f'WHERE "id" = {mid};\n'
        )
    sql_file.write(
        'UPDATE "cic_manufactories" SET "name_en" = \'GEOTOMOGRAPHIE (Germany)\' WHERE "id" = 63;\n'
        'UPDATE "cic_manufactories" SET "name_en" = \'DMT Group (Germany)\' WHERE "id" = 64;\n'
        'UPDATE "cic_manufactories" SET "name_en" = \'IRIS (France)\' WHERE "id" = 65;\n'
        'UPDATE "cic_manufactories" SET "name_en" = COALESCE(NULLIF("name_en", \'\'), "name"), '
        '"alias_en" = COALESCE(NULLIF("alias_en", \'\'), "alias") WHERE "name_en" IS NULL OR "alias_en" IS NULL;\n\n'
    )
    counts["cic_manufactories_en_merged"] = len(rows)

    # 6. cic_menus_groups
    rows = fetch_fn("fs_menus_groups_en")
    sql_file.write("-- Unified EN columns: cic_menus_groups\n")
    for r in rows:
        gid = int(r["id"])
        sql_file.write(
            f'UPDATE "cic_menus_groups" SET '
            f'"group_name_en" = {coerce_value(r.get("group_name"), "varchar", "group_name_en", "cic_menus_groups")} '
            f'WHERE "id" = {gid};\n'
        )
    sql_file.write("\n")
    counts["cic_menus_groups_en_merged"] = len(rows)

    # 7. cic_config
    rows = fetch_fn("fs_config_en")
    sql_file.write("-- Unified EN columns: cic_config\n")
    for r in rows:
        raw_name = str(r.get("name") or "").strip()
        if not raw_name:
            continue
        key_name = "footer_bottom" if raw_name.lower() == "fotter_bottom" else raw_name
        key_lit = coerce_value(key_name, "varchar", "name", "cic_config")
        t_lit = coerce_value(r.get("title"), "varchar", "title_en", "cic_config")
        v_lit = coerce_value(r.get("value"), "text", "value_en", "cic_config")
        sql_file.write(
            f'UPDATE "cic_config" SET "title_en" = {t_lit}, "value_en" = {v_lit} '
            f'WHERE lower(btrim("name")) = lower(btrim({key_lit}));\n'
        )
    sql_file.write(
        'UPDATE "cic_config" SET "name" = \'footer_bottom\' WHERE lower(btrim("name")) = \'fotter_bottom\';\n\n'
    )
    counts["cic_config_en_merged"] = len(rows)

    # 8. cic_config_modules
    rows = fetch_fn("fs_config_modules_en")
    sql_file.write("-- Unified EN columns: cic_config_modules\n")
    for r in rows:
        mid = int(r["id"])
        sql_file.write(
            f'UPDATE "cic_config_modules" SET '
            f'"title_en" = {coerce_value(r.get("title"), "varchar", "title_en", "cic_config_modules")}, '
            f'"value_seo_title_en" = {coerce_value(r.get("value_seo_title"), "varchar", "value_seo_title_en", "cic_config_modules")}, '
            f'"value_seo_keyword_en" = {coerce_value(r.get("value_seo_keyword"), "varchar", "value_seo_keyword_en", "cic_config_modules")}, '
            f'"value_seo_description_en" = {coerce_value(r.get("value_seo_description"), "varchar", "value_seo_description_en", "cic_config_modules")} '
            f'WHERE "id" = {mid};\n'
        )
    sql_file.write('UPDATE "cic_config_modules" SET "published" = TRUE WHERE "id" = 11;\n\n')
    counts["cic_config_modules_en_merged"] = len(rows)

    # 9. cic_business
    rows = fetch_fn("fs_business_en")
    sql_file.write("-- Unified EN columns: cic_business\n")
    for r in rows:
        bid = int(r["id"])
        sql_file.write(
            f'UPDATE "cic_business" SET '
            f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_business")} '
            f'WHERE "id" = {bid};\n'
        )
    sql_file.write(
        'UPDATE "cic_business" SET "name_en" = COALESCE(NULLIF("name_en", \'\'), '
        'REPLACE(REPLACE("name", \'Miền Bắc\', \'Northern Region\'), \'Miền Nam\', \'Southern Region\')) '
        'WHERE "name_en" IS NULL OR "name_en" = \'\';\n\n'
    )
    counts["cic_business_en_merged"] = len(rows)

    # 10. cic_services (remap EN id=10 '360 Web Services' -> VI id=13 'Web 360 tương tác thông minh')
    rows = fetch_fn("fs_services_en")
    sql_file.write("-- Unified EN columns: cic_services (remap EN id=10 -> VI id=13)\n")
    for r in rows:
        sid = int(r["id"])
        target_id = 13 if sid == 10 else sid
        sql_file.write(
            f'UPDATE "cic_services" SET '
            f'"title_en" = {coerce_value(r.get("title"), "varchar", "title_en", "cic_services")}, '
            f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_services")}, '
            f'"summary_en" = {coerce_value(r.get("summary"), "text", "summary_en", "cic_services")}, '
            f'"content_en" = {coerce_value(r.get("content"), "text", "content_en", "cic_services")}, '
            f'"seo_title_en" = {coerce_value(r.get("seo_title") or r.get("title"), "varchar", "seo_title_en", "cic_services")}, '
            f'"seo_keyword_en" = {coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_services")}, '
            f'"seo_description_en" = {coerce_value(r.get("seo_description") or r.get("summary"), "varchar", "seo_description_en", "cic_services")} '
            f'WHERE "id" = {target_id};\n'
        )
    # Fill English translations for the 3 services not present in fs_services_en (id=10, 11, 12) without copying Vietnamese content into content_en
    sql_file.write(
        'UPDATE "cic_services" SET "title_en" = \'Unit Price & Construction Price Index Consulting\', '
        '"alias_en" = \'unit-price-and-price-index-consulting\', '
        '"summary_en" = \'Specialized consulting on construction unit prices, cost norms, and price index determination for infrastructure and civil projects.\', '
        '"content_en" = COALESCE(NULLIF("content_en", \'\'), \'<p><strong>Unit Price &amp; Construction Price Index Consulting</strong></p><p>Specialized consulting on construction unit prices, cost norms, and price index determination for infrastructure and civil projects.</p>\'), '
        '"seo_title_en" = \'Unit Price & Construction Price Index Consulting | CIC\' '
        'WHERE "id" = 10 AND ("title_en" IS NULL OR "title_en" = \'\');\n'
        'UPDATE "cic_services" SET "title_en" = \'Greenhouse Gas Inventory & Net Zero Consulting\', '
        '"alias_en" = \'greenhouse-gas-inventory-consulting\', '
        '"summary_en" = \'Comprehensive GHG inventory, CBAM reporting, LCA/EPD lifecycle assessment, and green transition consulting for enterprises.\', '
        '"content_en" = COALESCE(NULLIF("content_en", \'\'), \'<p><strong>Greenhouse Gas Inventory &amp; Net Zero Consulting</strong></p><p>Comprehensive GHG inventory, CBAM reporting, LCA/EPD lifecycle assessment, and green transition consulting for enterprises.</p>\'), '
        '"seo_title_en" = \'Greenhouse Gas Inventory & Net Zero Consulting | CIC\' '
        'WHERE "id" = 11 AND ("title_en" IS NULL OR "title_en" = \'\');\n'
        'UPDATE "cic_services" SET "title_en" = \'Bankable Wind Power Yield Assessment\', '
        '"alias_en" = \'bankable-wind-power-yield-assessment\', '
        '"summary_en" = \'Bankable wind resource measurement, Lidar data verification, and energy yield assessment according to international standards.\', '
        '"content_en" = COALESCE(NULLIF("content_en", \'\'), \'<p><strong>Bankable Wind Power Yield Assessment</strong></p><p>Bankable wind resource measurement, Lidar data verification, and energy yield assessment according to international standards.</p>\'), '
        '"seo_title_en" = \'Bankable Wind Power Yield Assessment | CIC\' '
        'WHERE "id" = 12 AND ("title_en" IS NULL OR "title_en" = \'\');\n\n'
    )
    counts["cic_services_en_merged"] = len(rows)

    return counts


def merge_products_and_relations(sql_file, fetch_fn, coerce_value, valid_ids):
    """Merge fs_products_en into cic_products, deduplicate cic_products_images, and merge relation tables."""
    vi_products = fetch_fn("fs_products")
    en_products = fetch_fn("fs_products_en")

    vi_by_id = {int(r["id"]): r for r in vi_products}
    vi_by_norm_name = {}
    vi_by_norm_alias = {}
    vi_by_norm_code = {}
    max_vi_id = max(vi_by_id.keys()) if vi_by_id else 1000

    for vid, r in vi_by_id.items():
        nn = _norm_token(r.get("name"))
        na = _norm_token(r.get("alias"))
        nc = _norm_token(r.get("code"))
        if nn:
            vi_by_norm_name[nn] = vid
        if na:
            vi_by_norm_alias[na] = vid
        if nc:
            vi_by_norm_code[nc] = vid

    en_to_vi_product_id = {}
    matched_count = 0
    inserted_en_only = 0

    sql_file.write("-- Unified EN columns & EN-only rows: cic_products\n")
    for r in en_products:
        eid = int(r["id"])
        ename = str(r.get("name") or "").strip()
        if not ename or ename.startswith("[Du lieu da bi xoa"):
            continue
        if len(VI_DIACRITIC_RE.findall(ename)) >= 2:
            continue
        raw_sum_plain = re.sub(r"<[^>]+>", " ", str(r.get("summary") or "")).strip()
        raw_desc_plain = re.sub(r"<[^>]+>", " ", str(r.get("description") or "")).strip()
        sum_is_en = len(raw_sum_plain) > 15 and len(VI_DIACRITIC_RE.findall(raw_sum_plain)) < 3
        desc_is_en = len(raw_desc_plain) > 15 and len(VI_DIACRITIC_RE.findall(raw_desc_plain)) < 3
        if not sum_is_en and not desc_is_en:
            continue
        clean_sum_en = r.get("summary") if sum_is_en else (raw_desc_plain[:240].strip() if desc_is_en else None)
        clean_desc_en = r.get("description") if desc_is_en else r.get("summary")
        raw_feat_plain = re.sub(r"<[^>]+>", " ", str(r.get("feature_details") or "")).strip()
        clean_feat_en = r.get("feature_details") if (raw_feat_plain and len(VI_DIACRITIC_RE.findall(raw_feat_plain)) < 3) else None

        nn = _norm_token(ename)
        na = _norm_token(r.get("alias"))
        nc = _norm_token(r.get("code"))

        target_vid = None
        # Check if same ID is the same product
        if eid in vi_by_id:
            vrow = vi_by_id[eid]
            vnn = _norm_token(vrow.get("name"))
            vna = _norm_token(vrow.get("alias"))
            vnc = _norm_token(vrow.get("code"))
            if (
                (nn and nn == vnn)
                or (na and na == vna)
                or (nc and nc == vnc)
                or (nn and vnn and (nn[:8] == vnn[:8]))
                or (r.get("image") and r.get("image") == vrow.get("image"))
                or (r.get("manufactory") and str(r.get("manufactory")) == str(vrow.get("manufactory")))
            ):
                target_vid = eid

        # Otherwise match by normalized name / code / alias across all VI products
        if target_vid is None:
            target_vid = (
                (vi_by_norm_name.get(nn) if nn else None)
                or (vi_by_norm_code.get(nc) if nc else None)
                or (vi_by_norm_alias.get(na) if na else None)
            )

        if target_vid is not None:
            en_to_vi_product_id[eid] = target_vid
            matched_count += 1
            sql_file.write(
                f'UPDATE "cic_products" SET '
                f'"name_en" = {coerce_value(r.get("name"), "varchar", "name_en", "cic_products")}, '
                f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_products")}, '
                f'"summary_en" = {coerce_value(clean_sum_en, "text", "summary_en", "cic_products")}, '
                f'"description_en" = {coerce_value(clean_desc_en, "text", "description_en", "cic_products")}, '
                f'"feature_details_en" = {coerce_value(clean_feat_en, "text", "feature_details_en", "cic_products")}, '
                f'"seo_title_en" = {coerce_value(r.get("seo_title") or r.get("name"), "varchar", "seo_title_en", "cic_products")}, '
                f'"seo_keyword_en" = {coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_products")}, '
                f'"seo_description_en" = {coerce_value(clean_sum_en, "text", "seo_description_en", "cic_products")} '
                f'WHERE "id" = {target_vid};\n'
            )
        else:
            # Genuine EN-only product: insert with NULL VI text columns so it does not leak onto VI /products
            new_id = eid if eid not in vi_by_id else (max_vi_id + 1)
            max_vi_id = max(max_vi_id, new_id)
            vi_by_id[new_id] = r
            valid_ids.setdefault("cic_products", set()).add(new_id)
            en_to_vi_product_id[eid] = new_id
            inserted_en_only += 1

            types_id_val = coerce_value(r.get("types_id"), "integer", "types_id", "cic_products")
            if types_id_val != "NULL" and int(types_id_val) not in valid_ids.get("cic_products_types", set()):
                types_id_val = "NULL"

            sql_file.write(
                f'INSERT INTO "cic_products" ('
                f'"id", "code", "category_id", "name", "alias", "category_name", "summary", "description", '
                f'"feature_details", "image", "icon", "video", "manufactory", "manufactory_name", "price", "price_old", '
                f'"types", "types_id", "application", "products_relates", "tags", "published", "ordering", "hits", '
                f'"show_in_home", "is_sell", "is_hot", "rating_count", "is_new", "teamview", '
                f'"seo_title", "seo_keyword", "seo_description", "created_time", "edited_time", '
                f'"name_en", "alias_en", "summary_en", "description_en", "feature_details_en", '
                f'"seo_title_en", "seo_keyword_en", "seo_description_en"'
                f') OVERRIDING SYSTEM VALUE VALUES ('
                f'{new_id}, '
                f'{coerce_value(r.get("code"), "varchar", "code", "cic_products")}, '
                f'{coerce_value(r.get("category_id"), "varchar", "category_id", "cic_products")}, '
                f'NULL, NULL, '
                f'{coerce_value(r.get("category_name"), "varchar", "category_name", "cic_products")}, '
                f'NULL, NULL, NULL, '
                f'{coerce_value(r.get("image"), "varchar", "image", "cic_products")}, '
                f'{coerce_value(r.get("icon"), "varchar", "icon", "cic_products")}, '
                f'{coerce_value(r.get("video"), "text", "video", "cic_products")}, '
                f'{coerce_value(r.get("manufactory"), "varchar", "manufactory", "cic_products")}, '
                f'{coerce_value(r.get("manufactory_name"), "varchar", "manufactory_name", "cic_products")}, '
                f'{coerce_value(r.get("price"), "varchar", "price", "cic_products")}, '
                f'{coerce_value(r.get("price_old"), "varchar", "price_old", "cic_products")}, '
                f'{coerce_value(r.get("types"), "varchar", "types", "cic_products")}, '
                f'{types_id_val}, '
                f'{coerce_value(r.get("application"), "varchar", "application", "cic_products")}, '
                f'{coerce_value(r.get("products_relates"), "varchar", "products_relates", "cic_products")}, '
                f'{coerce_value(r.get("tags"), "varchar", "tags", "cic_products")}, '
                f'{coerce_value(r.get("published", 1), "boolean", "published", "cic_products")}, '
                f'{coerce_value(r.get("ordering", 1), "integer", "ordering", "cic_products")}, '
                f'{coerce_value(r.get("hits", 0), "integer", "hits", "cic_products")}, '
                f'{coerce_value(r.get("show_in_home", 0), "boolean", "show_in_home", "cic_products")}, '
                f'{coerce_value(r.get("is_sell", 0), "boolean", "is_sell", "cic_products")}, '
                f'{coerce_value(r.get("is_hot", 0), "boolean", "is_hot", "cic_products")}, '
                f'{coerce_value(r.get("rating_count", 0), "integer", "rating_count", "cic_products")}, '
                f'{coerce_value(r.get("is_new", 0), "boolean", "is_new", "cic_products")}, '
                f'{coerce_value(r.get("teamview", 0), "boolean", "teamview", "cic_products")}, '
                f'NULL, NULL, NULL, '
                f'{coerce_value(r.get("created_time") or "2024-01-01 00:00:00", "timestamptz", "created_time", "cic_products")}, '
                f'{coerce_value(r.get("edited_time") or "2024-01-01 00:00:00", "timestamptz", "edited_time", "cic_products")}, '
                f'{coerce_value(r.get("name"), "varchar", "name_en", "cic_products")}, '
                f'{coerce_value(r.get("alias"), "varchar", "alias_en", "cic_products")}, '
                f'{coerce_value(clean_sum_en, "text", "summary_en", "cic_products")}, '
                f'{coerce_value(clean_desc_en, "text", "description_en", "cic_products")}, '
                f'{coerce_value(clean_feat_en, "text", "feature_details_en", "cic_products")}, '
                f'{coerce_value(r.get("seo_title") or r.get("name"), "varchar", "seo_title_en", "cic_products")}, '
                f'{coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_products")}, '
                f'{coerce_value(clean_sum_en, "text", "seo_description_en", "cic_products")}'
                f') ON CONFLICT DO NOTHING;\n'
            )

    sql_file.write("\n")

    # Deduplicate and merge additional product images from fs_products_images_en
    vi_imgs = fetch_fn("fs_products_images")
    en_imgs = fetch_fn("fs_products_images_en")
    existing_img_pairs = {
        (int(r["record_id"]), str(r.get("image") or "").strip())
        for r in vi_imgs
        if r.get("record_id") and r.get("image")
    }
    valid_prod_ids = valid_ids.get("cic_products", set())
    valid_cat_ids = valid_ids.get("cic_products_categories", set())
    valid_app_ids = valid_ids.get("cic_application", set())

    added_imgs = 0
    sql_file.write("-- Deduplicated additional images from fs_products_images_en\n")
    for r in en_imgs:
        raw_rec = r.get("record_id")
        img_str = str(r.get("image") or "").strip()
        if not raw_rec or not img_str:
            continue
        rec_id = en_to_vi_product_id.get(int(raw_rec), int(raw_rec))
        if rec_id not in valid_prod_ids or (rec_id, img_str) in existing_img_pairs:
            continue
        existing_img_pairs.add((rec_id, img_str))
        added_imgs += 1
        sql_file.write(
            f'INSERT INTO "cic_products_images" ("record_id", "image", "ordering", "title") VALUES ('
            f'{rec_id}, '
            f'{coerce_value(img_str, "varchar", "image", "cic_products_images")}, '
            f'{coerce_value(r.get("ordering", 0), "integer", "ordering", "cic_products_images")}, '
            f'{coerce_value(r.get("title"), "varchar", "title", "cic_products_images")}'
            f');\n'
        )
    sql_file.write("\n")

    # Merge additional N-N relations from fs_products_en for mapped/inserted products
    cat_rel_rows = []
    app_rel_rows = []
    rel_prod_rows = []
    for r in en_products:
        eid = int(r["id"])
        pid = en_to_vi_product_id.get(eid)
        if not pid or pid not in valid_prod_ids:
            continue
        # Categories CSV
        for part in str(r.get("category_id") or "").split(","):
            tok = part.strip()
            if tok.isdigit() and int(tok) in valid_cat_ids:
                cat_rel_rows.append(f"  ({pid}, {int(tok)})")
        # Applications CSV (remap 8 -> 13)
        seen_app = set()
        for pos, part in enumerate(str(r.get("application") or "").split(","), start=1):
            tok = part.strip()
            if tok.isdigit():
                aid = 13 if int(tok) == 8 else int(tok)
                if aid in valid_app_ids and aid not in seen_app:
                    seen_app.add(aid)
                    app_rel_rows.append(f"  ({pid}, {aid}, {pos})")
        # Related products CSV (remap via en_to_vi_product_id)
        seen_rel = set()
        for pos, part in enumerate(str(r.get("products_relates") or "").split(","), start=1):
            tok = part.strip()
            if tok.isdigit():
                rid = en_to_vi_product_id.get(int(tok), int(tok))
                if rid in valid_prod_ids and rid != pid and rid not in seen_rel:
                    seen_rel.add(rid)
                    rel_prod_rows.append(f"  ({pid}, {rid}, {pos})")

    if cat_rel_rows:
        sql_file.write('INSERT INTO "cic_products_categories_rel" (product_id, category_id) VALUES\n')
        sql_file.write(",\n".join(cat_rel_rows) + "\nON CONFLICT DO NOTHING;\n\n")
    if app_rel_rows:
        sql_file.write('INSERT INTO "cic_products_applications_rel" (product_id, application_id, ordering) VALUES\n')
        sql_file.write(",\n".join(app_rel_rows) + "\nON CONFLICT DO NOTHING;\n\n")
    if rel_prod_rows:
        sql_file.write('INSERT INTO "cic_products_related_rel" (product_id, related_product_id, ordering) VALUES\n')
        sql_file.write(",\n".join(rel_prod_rows) + "\nON CONFLICT DO NOTHING;\n\n")

    return {
        "cic_products_en_matched": matched_count,
        "cic_products_en_inserted": inserted_en_only,
        "cic_products_images_en_added": added_imgs,
    }


def merge_events_news_and_contacts(sql_file, fetch_fn, coerce_value):
    """Merge fs_event_en into cic_event, fs_news_en into cic_news, and fs_contact_en into cic_contact."""
    # 1. cic_event (16 genuine English events mapped 1-to-1 to VI events)
    en_events = fetch_fn("fs_event_en")
    merged_events = 0
    sql_file.write("-- Unified EN columns: cic_event (skipping 4 untranslated VI copy rows id=2,3,4,6)\n")
    for r in en_events:
        eid = int(r["id"])
        target_vid = EVENT_EN_TO_VI_ID_MAP.get(eid)
        if not target_vid:
            continue
        merged_events += 1
        sql_file.write(
            f'UPDATE "cic_event" SET '
            f'"title_en" = {coerce_value(r.get("title"), "varchar", "title_en", "cic_event")}, '
            f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_event")}, '
            f'"chu_de_en" = {coerce_value(r.get("chu_de"), "varchar", "chu_de_en", "cic_event")}, '
            f'"place_en" = {coerce_value(r.get("place"), "varchar", "place_en", "cic_event")}, '
            f'"summary_en" = {coerce_value(r.get("summary"), "text", "summary_en", "cic_event")}, '
            f'"content_en" = {coerce_value(r.get("content"), "text", "content_en", "cic_event")}, '
            f'"seo_title_en" = {coerce_value(r.get("seo_title") or r.get("title"), "varchar", "seo_title_en", "cic_event")}, '
            f'"seo_keyword_en" = {coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_event")}, '
            f'"seo_description_en" = {coerce_value(r.get("seo_description") or r.get("summary"), "text", "seo_description_en", "cic_event")} '
            f'WHERE "id" = {target_vid};\n'
        )
    sql_file.write("\n")

    # 2. cic_news (skip ~165 untranslated VI copies, match ~135 genuine EN translations to VI rows)
    vi_news = fetch_fn("fs_news")
    en_news = fetch_fn("fs_news_en")

    vi_by_id = {int(r["id"]): r for r in vi_news}
    vi_titles_lower = {str(r.get("title") or "").strip().lower() for r in vi_news if r.get("title")}
    vi_by_img_exact = {}
    vi_by_img_base = {}
    vi_by_date = {}
    max_news_id = max(vi_by_id.keys()) if vi_by_id else 2000

    for vid, r in vi_by_id.items():
        img = str(r.get("image") or "").strip()
        if img:
            vi_by_img_exact[img] = vid
            bkey = _img_basename_key(img)
            if bkey:
                vi_by_img_base[bkey] = vid
        ct = r.get("created_time")
        if ct:
            dstr = str(ct)[:10]
            vi_by_date.setdefault(dstr, []).append((vid, r))

    skipped_vi_news = 0
    matched_en_news = 0
    inserted_en_news = 0
    used_vi_news_ids = set()

    sql_file.write("-- Unified EN columns: cic_news (filtering out ~165 untranslated VI copy rows)\n")
    for r in en_news:
        eid = int(r["id"])
        title = str(r.get("title") or "").strip()
        if _is_untranslated_vietnamese(title, vi_titles_lower):
            skipped_vi_news += 1
            continue

        target_vid = None
        img = str(r.get("image") or "").strip()
        ct_str = str(r.get("created_time") or "")[:10]

        # Priority 1: Same ID and same date or image
        if eid in vi_by_id and eid not in used_vi_news_ids:
            vrow = vi_by_id[eid]
            if str(vrow.get("created_time") or "")[:10] == ct_str or (img and img == str(vrow.get("image") or "").strip()):
                target_vid = eid

        # Priority 2: Exact image or stripped-timestamp image basename
        if target_vid is None and img:
            cand = vi_by_img_exact.get(img) or vi_by_img_base.get(_img_basename_key(img))
            if cand and cand not in used_vi_news_ids:
                target_vid = cand

        # Priority 3: Same creation date ONLY when image prefix also matches (avoid pairing unrelated same-day news)
        if target_vid is None and ct_str in vi_by_date and img:
            candidates = [(vid, vr) for vid, vr in vi_by_date[ct_str] if vid not in used_vi_news_ids]
            prefix = os.path.basename(img)[:10].lower()
            for vid, vr in candidates:
                vimg = os.path.basename(str(vr.get("image") or "")).lower()
                if prefix and vimg.startswith(prefix):
                    target_vid = vid
                    break

        if target_vid is not None:
            used_vi_news_ids.add(target_vid)
            matched_en_news += 1
            sql_file.write(
                f'UPDATE "cic_news" SET '
                f'"title_en" = {coerce_value(title, "varchar", "title_en", "cic_news")}, '
                f'"alias_en" = {coerce_value(r.get("alias"), "varchar", "alias_en", "cic_news")}, '
                f'"summary_en" = {coerce_value(r.get("summary"), "text", "summary_en", "cic_news")}, '
                f'"content_en" = {coerce_value(r.get("content"), "text", "content_en", "cic_news")}, '
                f'"seo_title_en" = {coerce_value(r.get("seo_title") or title, "varchar", "seo_title_en", "cic_news")}, '
                f'"seo_keyword_en" = {coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_news")}, '
                f'"seo_description_en" = {coerce_value(r.get("seo_description") or r.get("summary"), "text", "seo_description_en", "cic_news")} '
                f'WHERE "id" = {target_vid};\n'
            )
        else:
            max_news_id += 1
            inserted_en_news += 1
            cat_id = r.get("category_id")
            cat_val = str(int(cat_id)) if cat_id and int(cat_id) in range(7, 17) else "7"
            sql_file.write(
                f'INSERT INTO "cic_news" ('
                f'"id", "category_id", "title", "alias", "summary", "content", "image", '
                f'"published", "ordering", "hits", "display_title", "show_in_homepage", "is_hot", "is_new", '
                f'"created_time", "updated_time", '
                f'"title_en", "alias_en", "summary_en", "content_en", "seo_title_en", "seo_keyword_en", "seo_description_en"'
                f') OVERRIDING SYSTEM VALUE VALUES ('
                f'{max_news_id}, {cat_val}, '
                f'NULL, NULL, NULL, NULL, '
                f'{coerce_value(r.get("image"), "varchar", "image", "cic_news")}, '
                f'{coerce_value(r.get("published", 1), "boolean", "published", "cic_news")}, '
                f'{coerce_value(r.get("ordering", 1), "integer", "ordering", "cic_news")}, '
                f'{coerce_value(r.get("hits", 0), "integer", "hits", "cic_news")}, '
                f'TRUE, '
                f'{coerce_value(r.get("show_in_homepage", 0), "boolean", "show_in_homepage", "cic_news")}, '
                f'{coerce_value(r.get("is_hot", 0), "boolean", "is_hot", "cic_news")}, '
                f'{coerce_value(r.get("is_new", 0), "boolean", "is_new", "cic_news")}, '
                f'{coerce_value(r.get("created_time") or "2024-01-01 00:00:00", "timestamptz", "created_time", "cic_news")}, '
                f'{coerce_value(r.get("updated_time") or "2024-01-01 00:00:00", "timestamptz", "updated_time", "cic_news")}, '
                f'{coerce_value(title, "varchar", "title_en", "cic_news")}, '
                f'{coerce_value(r.get("alias"), "varchar", "alias_en", "cic_news")}, '
                f'{coerce_value(r.get("summary"), "text", "summary_en", "cic_news")}, '
                f'{coerce_value(r.get("content"), "text", "content_en", "cic_news")}, '
                f'{coerce_value(r.get("seo_title") or title, "varchar", "seo_title_en", "cic_news")}, '
                f'{coerce_value(r.get("seo_keyword"), "varchar", "seo_keyword_en", "cic_news")}, '
                f'{coerce_value(r.get("seo_description") or r.get("summary"), "text", "seo_description_en", "cic_news")}'
                f') ON CONFLICT DO NOTHING;\n'
            )
    sql_file.write("\n")

    # 3. cic_contact (append non-test rows from fs_contact_en with locale='en')
    vi_contacts = fetch_fn("fs_contact")
    en_contacts = fetch_fn("fs_contact_en")
    max_contact_id = max((int(r["id"]) for r in vi_contacts), default=500)
    appended_contacts = 0

    sql_file.write("-- Unified EN contact submissions: cic_contact (locale='en', skipping 8 duplicate test rows)\n")
    for r in en_contacts:
        cid = int(r["id"])
        fn = str(r.get("fullname") or "").strip().lower()
        if cid in range(2, 10) and fn == "test":
            continue
        max_contact_id += 1
        appended_contacts += 1
        sql_file.write(
            f'INSERT INTO "cic_contact" ('
            f'"id", "email", "fullname", "telephone", "subject", "address", "content", "title", "message", '
            f'"published", "ordering", "website", "parts_email", "created_time", "edited_time", "locale"'
            f') OVERRIDING SYSTEM VALUE VALUES ('
            f'{max_contact_id}, '
            f'{coerce_value(r.get("email") or "", "varchar", "email", "cic_contact")}, '
            f'{coerce_value(r.get("fullname"), "varchar", "fullname", "cic_contact")}, '
            f'{coerce_value(r.get("telephone"), "varchar", "telephone", "cic_contact")}, '
            f'{coerce_value(r.get("subject"), "varchar", "subject", "cic_contact")}, '
            f'{coerce_value(r.get("address"), "varchar", "address", "cic_contact")}, '
            f'{coerce_value(r.get("content"), "text", "content", "cic_contact")}, '
            f'{coerce_value(r.get("title"), "varchar", "title", "cic_contact")}, '
            f'{coerce_value(r.get("message"), "text", "message", "cic_contact")}, '
            f'{coerce_value(r.get("published", 0), "boolean", "published", "cic_contact")}, '
            f'{coerce_value(r.get("ordering", 0), "integer", "ordering", "cic_contact")}, '
            f'{coerce_value(r.get("website"), "varchar", "website", "cic_contact")}, '
            f'{coerce_value(r.get("parts_email"), "varchar", "parts_email", "cic_contact")}, '
            f'{coerce_value(r.get("created_time") or "2024-01-01 00:00:00", "timestamptz", "created_time", "cic_contact")}, '
            f'{coerce_value(r.get("edited_time") or "2024-01-01 00:00:00", "timestamptz", "edited_time", "cic_contact")}, '
            f'\'en\''
            f') ON CONFLICT DO NOTHING;\n'
        )
    sql_file.write("\n")

    return {
        "cic_event_en_merged": merged_events,
        "cic_news_en_skipped_vi_copies": skipped_vi_news,
        "cic_news_en_matched": matched_en_news,
        "cic_news_en_inserted": inserted_en_news,
        "cic_contact_en_appended": appended_contacts,
    }


def export_all_unified_en_data(
    sql_file,
    valid_ids,
    mysql_connect,
    get_latin1_columns,
    fix_mislabeled_text,
    coerce_value,
    latin1_tables,
):
    """Entry point invoked by export_sql.py after base VI tables and CSV relations are exported."""
    def fetch_fn(tbl):
        return _fetch_mysql_dicts(mysql_connect, get_latin1_columns, fix_mislabeled_text, latin1_tables, tbl)

    sql_file.write("-- ============================================================\n")
    sql_file.write("-- PHASE B: CLEAN-SLATE VI/EN UNIFICATION MERGE (fs_*_en -> cic_*)\n")
    sql_file.write("-- ============================================================\n\n")

    stats = {}
    stats.update(merge_taxonomies_and_config(sql_file, fetch_fn, coerce_value))
    stats.update(merge_products_and_relations(sql_file, fetch_fn, coerce_value, valid_ids))
    stats.update(merge_events_news_and_contacts(sql_file, fetch_fn, coerce_value))

    # Sync identity sequences for all modified tables
    for tbl in (
        "cic_products",
        "cic_products_images",
        "cic_application",
        "cic_services",
        "cic_news",
        "cic_event",
        "cic_contact",
        "cic_config",
    ):
        sql_file.write(
            f"SELECT setval(pg_get_serial_sequence('\"{tbl}\"', 'id'), "
            f"COALESCE((SELECT MAX(id) FROM \"{tbl}\"), 1), "
            f"EXISTS(SELECT 1 FROM \"{tbl}\"));\n"
        )
    sql_file.write("\n")

    # Clean-slate data normalization (no separate patchwork needed)
    sql_file.write("-- Clean-slate normalization: unify CIC 1990 orange logo across VI/EN light/dark, remove legacy permission task rows, cap news/product featured limits, deduplicate aliases\n")
    sql_file.write('UPDATE "cic_config" SET "value" = \'/LOGO - 1990-08.png\', "value_en" = \'/LOGO - 1990-08.png\' WHERE lower(btrim("name")) IN (\'logo\', \'logo_white\');\n')
    sql_file.write('UPDATE "cic_config_enjicad" SET "value" = \'/LOGO - 1990-08.png\' WHERE lower(btrim("name")) IN (\'logo\', \'logo_white\');\n')
    sql_file.write('DELETE FROM "cic_permission_tasks" WHERE "id" < 100;\n')
    sql_file.write(
        'WITH ranked_hot AS (\n'
        '  SELECT id, row_number() OVER (ORDER BY published DESC NULLS LAST, coalesce(start_time, created_time, updated_time, \'-infinity\'::timestamptz) DESC, id DESC) AS rn\n'
        '  FROM "cic_news" WHERE is_hot IS TRUE\n'
        ') UPDATE "cic_news" n SET is_hot = (r.rn <= 4), show_in_homepage = (r.rn <= 4), ordering = CASE WHEN r.rn <= 4 THEN r.rn::int ELSE 0 END FROM ranked_hot r WHERE n.id = r.id;\n'
        'UPDATE "cic_news" SET ordering = 0 WHERE is_hot IS DISTINCT FROM TRUE;\n'
        'WITH ranked_ev AS (\n'
        '  SELECT id, row_number() OVER (ORDER BY published DESC NULLS LAST, CASE WHEN time_event >= now() OR (end_time IS NOT NULL AND end_time >= now()) THEN 0 ELSE 1 END ASC, time_event DESC NULLS LAST, id DESC) AS rn\n'
        '  FROM "cic_event" WHERE is_hot IS TRUE\n'
        ') UPDATE "cic_event" e SET is_hot = (r.rn <= 4), show_in_homepage = (r.rn <= 4), ordering = CASE WHEN r.rn <= 4 THEN r.rn::int ELSE 0 END FROM ranked_ev r WHERE e.id = r.id;\n'
        'UPDATE "cic_event" SET ordering = 0, show_in_homepage = false WHERE is_hot IS DISTINCT FROM TRUE;\n'
        'WITH ranked_prod AS (\n'
        '  SELECT id, row_number() OVER (ORDER BY CASE WHEN coalesce(ordering, 0) > 0 THEN ordering ELSE 999999 END ASC, coalesce(edited_time, created_time) DESC NULLS LAST, id DESC) AS rn\n'
        '  FROM "cic_products" WHERE is_hot IS TRUE\n'
        ') UPDATE "cic_products" p SET is_hot = (r.rn <= 6), ordering = CASE WHEN r.rn <= 6 THEN r.rn::int ELSE 0 END FROM ranked_prod r WHERE p.id = r.id;\n'
        'UPDATE "cic_products" SET ordering = 0 WHERE is_hot IS DISTINCT FROM TRUE;\n'
        'WITH ranked_svc AS (\n'
        '  SELECT id, row_number() OVER (ORDER BY CASE WHEN coalesce(ordering, 0) > 0 THEN ordering ELSE 999999 END ASC, id ASC) AS rn\n'
        '  FROM "cic_services"\n'
        ') UPDATE "cic_services" s SET ordering = CASE WHEN r.rn <= 4 THEN r.rn::int ELSE (96 + r.rn)::int END FROM ranked_svc r WHERE s.id = r.id;\n'
    )
    for alias_tbl in (
        "cic_news",
        "cic_event",
        "cic_products",
        "cic_services",
        "cic_manufactories",
        "cic_application",
        "cic_products_categories",
        "cic_news_categories",
        "cic_products_types",
    ):
        for col in ("alias", "alias_en"):
            sql_file.write(
                f'WITH dup AS (\n'
                f'  SELECT id, row_number() OVER (PARTITION BY lower(btrim("{col}")) ORDER BY published DESC NULLS LAST, id DESC) AS rn\n'
                f'  FROM "{alias_tbl}" WHERE "{col}" IS NOT NULL AND btrim("{col}") <> \'\'\n'
                f') UPDATE "{alias_tbl}" t SET "{col}" = btrim(t."{col}") || \'-\' || t.id FROM dup WHERE t.id = dup.id AND dup.rn > 1;\n'
                f'CREATE UNIQUE INDEX IF NOT EXISTS "ux_{alias_tbl}_{col}_norm" ON "{alias_tbl}" (lower(btrim("{col}"))) WHERE "{col}" IS NOT NULL AND btrim("{col}") <> \'\';\n'
            )
    sql_file.write(
        'DROP TRIGGER IF EXISTS trg_cic_news_placement_limit ON "cic_news";\n'
        'CREATE TRIGGER trg_cic_news_placement_limit BEFORE INSERT OR UPDATE OF is_hot, show_in_homepage, published ON "cic_news" FOR EACH ROW EXECUTE FUNCTION cic_web.cic_enforce_news_placement_limit();\n\n'
    )

    log.info("Completed unified EN data merge: %s", stats)
    return stats
