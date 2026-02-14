import React from 'react';
import axios from 'axios';
import i18n from 'i18next';

const localCache = new Map();

export async function translateBatch(texts, targetLang) {
  const target = targetLang || i18n.language || 'en';
  if (!texts || texts.length === 0 || target.startsWith('en')) return texts;

  const need = [];
  const idx = [];
  const out = Array.from(texts);
  for (let i = 0; i < texts.length; i++) {
    const t = String(texts[i] || '');
    const key = `${target}|${t}`;
    if (localCache.has(key)) out[i] = localCache.get(key);
    else { need.push(t); idx.push(i); }
  }
  if (need.length === 0) return out;
  try {
    const res = await axios.post('/api/translate', { texts: need, target });
    const tr = res.data?.translations || need;
    tr.forEach((val, j) => {
      const i = idx[j];
      out[i] = val;
      localCache.set(`${target}|${need[j]}`, val);
    });
  } catch {
    // fallback: leave originals
  }
  return out;
}

export function TransText({ text }) {
  const [val, setVal] = React.useState(text || '');
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      const [translated] = await translateBatch([text || ''], null);
      if (mounted) setVal(translated);
    })();
    return () => { mounted = false; };
  }, [text, i18n.language]);
  return val || '';
}


