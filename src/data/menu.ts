import type { AppData, Product, TableData } from '@/types';
import { defaultTableName } from '@/lib/utils';

const MENU: [string, [string, number][]][] = [
  ['Morfi', [
    ['Pizzas de masa madre', 15000],
    ['Pizzetas', 7000],
    ['Papas fritas', 6000],
    ['Papas snack', 4000],
    ['Empanadas', 2500],
    ['Tostados', 7000],
    ['Bastones de muzza', 8000],
    ['Bastones de pollo', 8000],
  ]],
  ['Sándwiches Clásicos', [
    ['Bondiola desmenuzada', 13000],
    ['Salame y queso', 12000],
    ['Lomito ahumado', 12000],
    ['Bondiola', 12000],
    ['Suma a tu sándwich fritas', 4000],
  ]],
  ['Cazuelas', [
    ['Maní', 1500],
    ['Queso y pimienta', 2800],
    ['Salame', 4000],
    ['Aceitunas', 2000],
  ]],
  ['Picadas', [
    ['Picada completa', 20000],
    ['Tabla Chido', 12000],
  ]],
  ['Cervezas', [
    ['Pintas 1114', 6000],
    ['Corona 330cc', 6000],
    ['Heineken 1L', 14000],
    ['Brahma 1L', 12000],
    ['Brahma 500cc', 5000],
    ['Heineken 500cc', 6000],
    ['1114 500cc', 6000],
  ]],
  ['Sin Alcohol', [
    ['Licuados', 5000],
    ['Limonada x 1L', 8000],
    ['Limonada x 500cc', 5000],
    ['Gaseosa 500cc', 3000],
    ['Gaseosa 350cc', 2500],
    ['Gaseosa de vidrio', 8000],
    ['Red Bull', 6000],
    ['Speed', 4000],
    ['Agua 500cc', 3000],
    ['Cerveza 0%', 4000],
  ]],
  ['Tragos Clásicos', [
    ['Skyy + Jugo/Speed', 9000],
    ['Smirnoff + Jugo/Speed', 9000],
    ['Absolut + RedBull', 13000],
    ['Fernet + Coca', 9000],
    ['Tito/Sernova', 6000],
    ['Malibu + Jugo/Speed', 10000],
    ['Ron de uva + Speed', 6000],
    ['Whisky + Coca', 8000],
    ['Gancia/Ginebra', 6000],
    ['Campari Orange', 6000],
    ['Carpano Orange', 5000],
    ['Aperol + Naranja', 8000],
  ]],
  ['Vinos', [
    ['Santa Julia Chenin', 16000],
    ['Luigi Bosca', 25000],
    ['Dilema Blanco Dulce', 12000],
    ['Trapiche Reserva Malbec', 20000],
    ['Los Helechos', 25000],
    ['Cordero con Piel de Lobo', 14000],
    ['Otro Loco Más', 10000],
    ['Perro Callejero', 15000],
    ['Trumpeter', 21000],
  ]],
  ["Gin's", [
    ['Forajido', 6000],
    ['La Mignon', 7000],
    ['Beefeater', 10000],
    ['Heráclito', 9000],
    ['Gordons', 8000],
    ['Bombay', 10000],
  ]],
  ['Medidas', [
    ['Jagger', 6000],
    ['Jagger + RedBull', 12000],
    ['Tequila', 4000],
    ['Baileys', 8000],
    ['Amarula', 8000],
    ["Sheridan's", 8000],
    ['Red Label', 6000],
    ['Black Label', 9000],
    ['Double Black Label', 12000],
    ['Licor Tambo', 5000],
  ]],
  ['Copones', [
    ['Smn/Sky', 15000],
    ['Fernet', 15000],
    ['Aperol', 13000],
    ['Absolut', 18000],
  ]],
  ['Cócteles', [
    ['Primavera', 12000],
    ['Conejo Herido', 12000],
    ['Bailey Cookie', 10000],
    ['Bailey Berries', 10000],
    ['Pantera Rosa', 10000],
    ['Rum Runner', 8000],
  ]],
  ['Aptos Celíacos', [
    ['Daiquiri', 10000],
    ['Little Mermaid', 9000],
    ['Gin Barbie', 9000],
    ['Malibu Sunset', 12000],
    ['Chocolate Dubai', 10000],
    ['Mojito', 10000],
    ['Último Suspiro', 10000],
    ['Hurricane', 10000],
    ['Aperol Frozzen', 8000],
    ['Laguna Azul', 8000],
    ['Mai Tai', 8000],
  ]],
  ['Equipos / Botellas', [
    ['Equipo de fernet', 55000],
    ['Equipo absolut', 80000],
    ['Equipo smirnoff sky', 4800],
  ]],
];

export function buildInitialProducts(): Product[] {
  const products: Product[] = [];
  let codigo = 1;
  for (const [categoria, items] of MENU) {
    for (const [nombre, precio] of items) {
      products.push({
        id: `seed-${codigo}`,
        codigo,
        nombre,
        categorias: [categoria],
        precio,
      });
      codigo++;
    }
  }
  return products;
}

export function buildInitialTables(): TableData[] {
  return Array.from({ length: 20 }, (_, i) => ({
    id: `seed-mesa-${i + 1}`,
    number: i + 1,
    name: defaultTableName(i + 1),
    items: [],
    payments: [],
  }));
}

export function buildInitialData(): AppData {
  return {
    tables: buildInitialTables(),
    products: buildInitialProducts(),
    movements: [],
    closeRecords: [],
    nightArchives: [],
    accountClients: [],
    accountEntries: [],
    promotions: [],
  };
}
