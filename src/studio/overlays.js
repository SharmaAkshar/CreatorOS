/**
 * Renders styled badge, title, subtitle/caption pill, and progress bar overlays
 * driven strictly by style JSON typography tokens and timeline time.
 */
export function createOverlayController({ rootEl, style, config, captions = [] }) {
  if (!config.overlays) {
    rootEl.style.display = 'none';
    return { update() {} };
  }

  const typo = style.typography || {};
  const fontFamily = typo.fontFamily || "'Inter', 'Segoe UI', system-ui, sans-serif";
  const textColor = typo.textColor || '#f8fafc';
  const mutedColor = typo.mutedColor || 'rgba(226, 232, 240, 0.78)';
  const accentColor = typo.accentColor || '#00e5ff';
  const badgeBg = typo.badgeBg || 'rgba(0, 229, 255, 0.14)';
  const badgeBorder = typo.badgeBorder || 'rgba(0, 229, 255, 0.42)';
  const captionBg = typo.captionBg || 'rgba(5, 7, 14, 0.72)';
  const scale = Math.max(0.55, Math.min(config.width, config.height) / 1080);

  rootEl.style.fontFamily = fontFamily;
  rootEl.style.color = textColor;

  const topGroup = document.createElement('div');
  topGroup.style.display = 'flex';
  topGroup.style.flexDirection = 'column';
  topGroup.style.alignItems = 'center';
  topGroup.style.gap = `${Math.round(14 * scale)}px`;
  topGroup.style.textAlign = 'center';

  const badge = document.createElement('div');
  badge.textContent = (style.name || 'CREATOROS').toUpperCase();
  badge.style.padding = `${Math.round(8 * scale)}px ${Math.round(18 * scale)}px`;
  badge.style.borderRadius = '999px';
  badge.style.fontSize = `${Math.round(20 * scale)}px`;
  badge.style.fontWeight = '700';
  badge.style.letterSpacing = '0.14em';
  badge.style.color = accentColor;
  badge.style.background = badgeBg;
  badge.style.border = `1px solid ${badgeBorder}`;

  const titleEl = document.createElement('div');
  titleEl.textContent = config.title || 'CreatorOS Studio';
  titleEl.style.fontSize = `${Math.round(54 * scale)}px`;
  titleEl.style.fontWeight = '800';
  titleEl.style.lineHeight = '1.08';
  titleEl.style.letterSpacing = '-0.02em';
  titleEl.style.textShadow = '0 4px 24px rgba(0, 0, 0, 0.45)';
  titleEl.style.maxWidth = '90%';

  topGroup.append(badge, titleEl);

  const bottomGroup = document.createElement('div');
  bottomGroup.style.display = 'flex';
  bottomGroup.style.flexDirection = 'column';
  bottomGroup.style.alignItems = 'center';
  bottomGroup.style.gap = `${Math.round(18 * scale)}px`;

  const captionEl = document.createElement('div');
  captionEl.style.padding = `${Math.round(14 * scale)}px ${Math.round(24 * scale)}px`;
  captionEl.style.borderRadius = `${Math.round(14 * scale)}px`;
  captionEl.style.background = captionBg;
  captionEl.style.border = `1px solid ${badgeBorder}`;
  captionEl.style.fontSize = `${Math.round(30 * scale)}px`;
  captionEl.style.fontWeight = '600';
  captionEl.style.lineHeight = '1.3';
  captionEl.style.textAlign = 'center';
  captionEl.style.maxWidth = '92%';
  captionEl.style.color = textColor;
  captionEl.textContent = config.subtitle || `${style.name || 'default'} • ${config.fps} fps`;

  const track = document.createElement('div');
  track.style.width = '56%';
  track.style.height = `${Math.max(3, Math.round(5 * scale))}px`;
  track.style.borderRadius = '999px';
  track.style.background = badgeBg;
  track.style.overflow = 'hidden';

  const fill = document.createElement('div');
  fill.style.height = '100%';
  fill.style.width = '0%';
  fill.style.background = accentColor;
  track.appendChild(fill);

  const metaEl = document.createElement('div');
  metaEl.style.fontSize = `${Math.round(18 * scale)}px`;
  metaEl.style.color = mutedColor;
  metaEl.style.letterSpacing = '0.06em';

  bottomGroup.append(captionEl, track, metaEl);
  rootEl.replaceChildren(topGroup, bottomGroup);

  return {
    update({ time, progress }) {
      const fadeIn = Math.min(1, time / 0.35);
      const fadeOut = Math.min(1, Math.max(0, (config.duration - time) / 0.35));
      const alpha = time <= 0.05 ? 1 : Math.max(0.25, Math.min(fadeIn, fadeOut));
      topGroup.style.opacity = String(alpha);
      fill.style.width = `${(Math.min(1, Math.max(0, progress)) * 100).toFixed(2)}%`;

      const activeCue = captions.find((c) => {
        const start = c.startSec ?? c.start ?? 0;
        const end = c.endSec ?? c.end ?? 0;
        return time >= start && time <= end;
      });
      if (activeCue) {
        captionEl.textContent = activeCue.text;
      } else if (config.subtitle) {
        captionEl.textContent = config.subtitle;
      }

      metaEl.textContent = `${time.toFixed(2)}s / ${config.duration.toFixed(2)}s`;
    }
  };
}
