import fs from 'node:fs';
import path from 'node:path';

export const STYLE_DOCS_EXCLUDED = new Set(['STYLE_CATALOG.md', 'CHANNEL_CHEAT_SHEET.md']);
export const REQUIRED_STYLE_KEYS = [
  'name',
  'description',
  'timing',
  'palette',
  'lighting',
  'post',
  'typography'
];

/**
 * Validates all style JSON profiles and ensures each has a consistent paired .md guide.
 */
export function validateStyles(rootDir) {
  const stylesDir = path.join(rootDir, 'styles');
  if (!fs.existsSync(stylesDir)) {
    return {
      valid: false,
      styles: [],
      errors: [`Missing styles directory at ${stylesDir}`],
      warnings: []
    };
  }

  const entries = fs.readdirSync(stylesDir);
  const jsonFiles = entries.filter((f) => f.endsWith('.json')).sort();
  const mdFiles = new Set(entries.filter((f) => f.endsWith('.md') && !STYLE_DOCS_EXCLUDED.has(f)));

  const errors = [];
  const warnings = [];
  const styles = [];

  for (const jsonFile of jsonFiles) {
    const slug = jsonFile.replace(/\.json$/, '');
    const jsonPath = path.join(stylesDir, jsonFile);
    const mdFile = `${slug}.md`;
    const mdPath = path.join(stylesDir, mdFile);

    let data;
    try {
      data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    } catch (err) {
      errors.push(`${jsonFile}: invalid JSON (${err.message})`);
      continue;
    }

    for (const key of REQUIRED_STYLE_KEYS) {
      if (!(key in data)) {
        errors.push(`${jsonFile}: missing required key "${key}"`);
      }
    }
    if (data.name && data.name !== slug) {
      warnings.push(`${jsonFile}: "name" (${data.name}) differs from filename slug (${slug})`);
    }

    const hasMd = mdFiles.has(mdFile) && fs.existsSync(mdPath);
    if (!hasMd) {
      errors.push(`${jsonFile}: missing paired Markdown guide styles/${mdFile}`);
    } else {
      const mdText = fs.readFileSync(mdPath, 'utf8');
      const mdLower = mdText.toLowerCase();
      const expectedTokens = [
        { label: 'palette.background', value: data.palette?.background },
        { label: 'palette.accentA', value: data.palette?.accentA },
        { label: 'palette.accentB', value: data.palette?.accentB },
        { label: 'timing.fps', value: data.timing?.fps != null ? String(data.timing.fps) : null },
        { label: 'timing.bpm', value: data.timing?.bpm != null ? String(data.timing.bpm) : null }
      ];
      for (const tok of expectedTokens) {
        if (!tok.value) continue;
        if (!mdLower.includes(String(tok.value).toLowerCase())) {
          errors.push(`${mdFile}: does not document ${tok.label} (${tok.value}) from ${jsonFile}`);
        }
      }
    }

    styles.push({
      slug,
      jsonFile,
      mdFile: hasMd ? mdFile : null,
      fps: data.timing?.fps ?? null,
      bpm: data.timing?.bpm ?? null
    });
  }

  // Flag orphan style .md files (excluding catalog/cheat sheet)
  for (const mdFile of mdFiles) {
    const slug = mdFile.replace(/\.md$/, '');
    if (!jsonFiles.includes(`${slug}.json`)) {
      warnings.push(`${mdFile}: no matching ${slug}.json profile`);
    }
  }

  return {
    valid: errors.length === 0,
    styles,
    errors,
    warnings
  };
}
