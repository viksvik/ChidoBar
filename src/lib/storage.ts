import type { AppData, Product, TableData } from '@/types';
import { buildInitialData } from '@/data/menu';
import { isRemoteEnabled, POS_ROW_ID, supabase } from '@/lib/supabase';
import { defaultTableName, productCategories } from '@/lib/utils';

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

function normalizeProduct(p: Partial<Product> & { categoria?: string }): Product {
  const cats = productCategories(p as Product);
  return {
    id: p.id || '',
    codigo: typeof p.codigo === 'number' ? p.codigo : 0,
    nombre: p.nombre || '',
    categorias: cats,
    precio: typeof p.precio === 'number' ? p.precio : 0,
  };
}

function normalizeTable(t: Partial<TableData>, index: number): TableData {
  const number =
    typeof t.number === 'number' && t.number > 0
      ? t.number
      : (() => {
          const m = String(t.name ?? '').match(/(\d+)/);
          return m ? parseInt(m[1], 10) : index + 1;
        })();
  return {
    id: t.id || `mesa-${number}`,
    number,
    name: t.name?.trim() || defaultTableName(number),
    items: Array.isArray(t.items) ? t.items : [],
    payments: Array.isArray(t.payments) ? t.payments : [],
    ajusteMonto: typeof t.ajusteMonto === 'number' ? t.ajusteMonto : undefined,
  };
}

export function normalize(parsed: Partial<AppData>): AppData {
  const products = assignCodes(
    (Array.isArray(parsed.products) ? parsed.products : []).map((p) =>
      normalizeProduct(p as Partial<Product> & { categoria?: string })
    )
  );
  const tables = (Array.isArray(parsed.tables) ? parsed.tables : []).map((t, i) =>
    normalizeTable(t as Partial<TableData>, i)
  );
  return {
    tables,
    products,
    movements: Array.isArray(parsed.movements) ? parsed.movements : [],
    closeRecords: Array.isArray(parsed.closeRecords) ? parsed.closeRecords : [],
    nightArchives: Array.isArray(parsed.nightArchives) ? parsed.nightArchives : [],
    accountClients: Array.isArray(parsed.accountClients) ? parsed.accountClients : [],
    accountEntries: Array.isArray(parsed.accountEntries) ? parsed.accountEntries : [],
    promotions: Array.isArray(parsed.promotions) ? parsed.promotions : [],
  };
}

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
