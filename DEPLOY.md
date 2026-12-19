# Chido Bar POS — Deploy (Cloudflare Pages + Supabase)

## A) Base de datos gratis (Supabase)

1. Entrá a https://supabase.com y creá una cuenta (gratis).
2. **New project** → nombre `chido-bar` (o el que quieras) → elegí región cercana (ej. South America) → contraseña de DB (guardala) → Create.
3. Esperá 1–2 minutos a que el proyecto quede **Active**.
4. Menú izquierdo → **SQL Editor** → **New query**.
5. Abrí el archivo `supabase/schema.sql` de este proyecto, copiá TODO el contenido y pegalo en el editor → **Run**.
6. (Opcional pero recomendado) **Database** → **Publications** / **Replication** → asegurate que la tabla `pos_state` esté en Realtime.
7. **Project Settings** (engranaje) → **API**:
   - Copiá **Project URL** → es `VITE_SUPABASE_URL`
   - Copiá **anon public** key → es `VITE_SUPABASE_ANON_KEY`

> Importante: la clave **anon** es pública a propósito (va en el front). No uses la **service_role**.

---

## B) Subir la web a Cloudflare Pages (gratis)

### Opción recomendada: con GitHub

1. Creá un repo en GitHub y subí **toda la carpeta `project/`** (sin `node_modules`).
2. Entrá a https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Elegí el repo.
4. Configuración de build:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** `/` (o la subcarpeta si el repo tiene más cosas)
5. **Environment variables** (Production y Preview):
   - `VITE_SUPABASE_URL` = la Project URL de Supabase
   - `VITE_SUPABASE_ANON_KEY` = la anon key de Supabase
6. **Save and Deploy**.
7. Cuando termine, Cloudflare te da una URL tipo `https://chido-bar.pages.dev`.
8. Abrila en los celulares de las empleadas (mejor “Agregar a pantalla de inicio”).

### Opción sin Git: Direct Upload

1. En tu PC, dentro de la carpeta del proyecto:

```bash
npm install
```

2. Creá un archivo `.env.local`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

3. Build:

```bash
npm run build
```

4. En Cloudflare Pages → **Upload assets** → subí el contenido de la carpeta **`dist/`**.

> Con Direct Upload, si cambiás las variables de entorno tenés que volver a buildear en tu PC y re-subir `dist`.

---

## C) Probar multi-dispositivo

1. Abrí la URL en dos celulares o dos navegadores.
2. En uno cargá un producto a una mesa.
3. En el otro, en unos segundos debería aparecer (Realtime). Si no, recargá.
4. Cerrá una noche → en **Cierre de Noche → Archivo de noches** se guarda ~2 semanas.

---

## D) Desarrollo local

```bash
cp .env.example .env.local
# editá .env.local con URL y anon key
npm install
npm run dev
```

Sin `.env.local` la app funciona solo con **localStorage** (un solo dispositivo).

---

## Seguridad (uso de bar)

Hoy cualquier persona con el link puede usar el sistema (pensado para uso interno). Más adelante se puede agregar:

- un PIN de acceso,
- o usuarios de Supabase Auth.

No compartas el link en redes públicas.
