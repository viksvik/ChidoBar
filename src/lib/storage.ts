import type { AppData, Product } from '@/types';
import { buildInitialData } from '@/data/menu';
import { isRemoteEnabled, POS_ROW_ID, supabase } from '@/lib/supabase';

const KEY = 'chido-pos-v2';
const KEY_LEGACY = 'chido-pos-v1';

function assignCodes(products: Product[]): Product[] {
  const used = new Set<number>();
  const result: Product[] = [];
  for (const p of products) {
    if (
      typeof p.codigo === 'number' &&
      Number.isFinite(p.codigo) &&
      p.codigo > 0 &&
      !used.has(p.codigo)
    ) {
      used.add(p.codigo);
      result.push(p);
    } else {
      result.push({ ...p, codigo: 0 });
    }
  }
  let next = 1;
  return result.map((p) => {
    if (p.codigo > 0) return p;
    while (used.has(next)) next++;
    used.add(next);
    return { ...p, codigo: next };
  });
}

export function normalize(parsed: Partial<AppData>): AppData {
  return {
    tables: Array.isArray(parsed.tables) ? parsed.tables : [],
    products: assignCodes(Array.isArray(parsed.products) ? parsed.products : []),
    movements: Array.isArray(parsed.movements) ? parsed.movements : [],
    closeRecords: Array.isArray(parsed.closeRecords) ? parsed.closeRecords : [],
    nightArchives: Array.isArray(parsed.nightArchives) ? parsed.nightArchives : [],
    accountClients: Array.isArray(parsed.accountClients) ? parsed.accountClients : [],
    accountEntries: Array.isArray(parsed.accountEntries) ? parsed.accountEntries : [],
    promotions: Array.isArray(parsed.promotions) ? parsed.promotions : [],
  };
}

/** Conserva solo archivos de noche de los últimos `days` días */
export function pruneNightArchives(
  archives: AppData['nightArchives'],
  days = 14
): AppData['nightArchives'] {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return archives.filter((a) => {
    const t = Date.parse(a.closedAt);
    if (Number.isNaN(t)) return true;
    return t >= cutoff;
  });
}

function withPrune(data: AppData): AppData {
  return {
    ...data,
    nightArchives: pruneNightArchives(data.nightArchives, 14),
  };
}

/** Carga inmediata desde el navegador (offline / primer paint) */
export function loadDataLocal(): AppData {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(KEY_LEGACY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      return withPrune(normalize(parsed));
    }
  } catch {
    // datos corruptos
  }
  return buildInitialData();
}

/** @deprecated usar loadDataLocal + loadDataRemote */
export function loadData(): AppData {
  return loadDataLocal();
}

export function saveDataLocal(data: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(withPrune(data)));
  } catch {
    // almacenamiento lleno o no disponible
  }
}

/** Guarda en localStorage y, si hay Supabase, también en la nube */
export function saveData(data: AppData) {
  const pruned = withPrune(data);
  saveDataLocal(pruned);
  void saveDataRemote(pruned);
}

export async function loadDataRemote(): Promise<AppData | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('pos_state')
      .select('data')
      .eq('id', POS_ROW_ID)
      .maybeSingle();
    if (error) {
      console.warn('[pos] load remote:', error.message);
      return null;
    }
    if (!data?.data) return null;
    return withPrune(normalize(data.data as Partial<AppData>));
  } catch (e) {
    console.warn('[pos] load remote failed', e);
    return null;
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingRemote: AppData | null = null;

/** Debounce 600ms para no saturar Supabase en cada toque */
export function saveDataRemote(data: AppData) {
  if (!supabase) return;
  pendingRemote = withPrune(data);
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const payload = pendingRemote;
    pendingRemote = null;
    if (!payload || !supabase) return;
    void supabase
      .from('pos_state')
      .upsert({
        id: POS_ROW_ID,
        data: payload,
        updated_at: new Date().toISOString(),
      })
      .then(({ error }) => {
        if (error) console.warn('[pos] save remote:', error.message);
      });
  }, 600);
}

export type RemoteChangeCallback = (data: AppData) => void;

/** Suscripción realtime: cuando otra empleada guarda, actualiza esta pantalla */
export function subscribeRemote(onChange: RemoteChangeCallback): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('pos_state_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'pos_state',
        filter: `id=eq.${POS_ROW_ID}`,
      },
      (payload) => {
        const row = payload.new as { data?: Partial<AppData> } | null;
        if (row?.data) {
          onChange(withPrune(normalize(row.data)));
        }
      }
    )
    .subscribe();

  return () => {
    void supabase!.removeChannel(channel);
  };
}

export { isRemoteEnabled };
