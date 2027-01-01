// Helpers de UI compartidos entre juegos.
import type { Country } from './data';

// querySelector tipado que falla ruidoso si el id no existe (mejor que `!`).
export function qs<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Elemento no encontrado: ${selector}`);
  return el;
}

// Mensaje de error de carga de datos, común a los juegos.
export function loadError(el: HTMLElement, err: unknown): void {
  el.textContent = 'No se pudieron cargar los datos. Recarga la página.';
  console.error(err);
}

// Enter mantenido: al terminar la ronda el foco pasa a «Jugar otra vez» y la
// repetición de la tecla la pulsaba sola, sin dejar ver el resultado.
document.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault();
});

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function span(className: string, text: string): HTMLSpanElement {
  const el = document.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
}

// «Queda 1 intento» / «Quedan N intentos» / «Sin intentos»: mismo texto en los pips y en el veredicto.
export function attemptsLeft(n: number): string {
  if (n <= 0) return 'Sin intentos';
  return n === 1 ? 'Queda 1 intento' : `Quedan ${n} intentos`;
}

// Pips de intentos (#fails): `used` rellenos de `max`, más la etiqueta de restantes.
export function renderPips(el: HTMLElement, max: number, used: number): void {
  el.replaceChildren(
    ...Array.from({ length: max }, (_, i) => span('pip' + (i < used ? ' used' : ''), '')),
    span('fails-label', attemptsLeft(max - used)),
  );
}

// Otro nombre del país que empiece por `q` (ya normalizado), si lo hay.
function altMatch(c: Country, q: string): string | undefined {
  return c.alt?.find((a) => normalize(a).startsWith(q));
}

// Texto para Enter sin coincidencias. `excluded` son los países que el juego ha
// sacado de los candidatos (ya probados): si el texto casa con uno, se dice eso.
export function noMatchText(query: string, excluded: Country[] = []): string {
  const q = normalize(query);
  return excluded.some((c) => normalize(c.name).includes(q) || altMatch(c, q))
    ? 'Ese país ya lo has probado.'
    : 'No hay ningún país con ese nombre.';
}

export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface ComboboxOpts {
  form: HTMLFormElement;
  input: HTMLInputElement;
  list: HTMLUListElement;
  candidates: () => Country[]; // ya filtrados: el juego decide exclusiones
  onPick: (c: Country) => void;
  onNoMatch: (query: string) => void; // Enter con texto que no casa con ningún candidato
}

// Combobox con autocompletado sin acentos, navegación con flechas y clic.
export function createCombobox(opts: ComboboxOpts): { clear(): void } {
  const { form, input, list, candidates, onPick, onNoMatch } = opts;
  let highlighted = -1;

  // Semántica ARIA del patrón combobox (cubre los tres juegos desde aquí).
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', list.id);
  list.setAttribute('role', 'listbox');

  function optionId(i: number): string {
    return `${list.id}-opt-${i}`;
  }

  // Sincroniza .active con aria-selected y aria-activedescendant.
  function setHighlight(i: number): void {
    highlighted = i;
    list.querySelectorAll('li').forEach((li, idx) => {
      const active = idx === i;
      li.classList.toggle('active', active);
      li.setAttribute('aria-selected', String(active));
    });
    if (i >= 0) input.setAttribute('aria-activedescendant', optionId(i));
    else input.removeAttribute('aria-activedescendant');
  }

  function matches(query: string): Country[] {
    const q = normalize(query);
    if (!q) return [];
    const starts: Country[] = [];
    const contains: Country[] = [];
    const byAlt: Country[] = []; // al final: «Irlanda» antes que Reino Unido por «Irlanda del Norte»
    for (const c of candidates()) {
      const n = normalize(c.name);
      if (n.startsWith(q)) starts.push(c);
      else if (n.includes(q)) contains.push(c);
      else if (altMatch(c, q)) byAlt.push(c);
    }
    return [...starts, ...contains, ...byAlt].slice(0, 8);
  }

  function hide(): void {
    list.hidden = true;
    list.replaceChildren();
    highlighted = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function pick(c: Country): void {
    input.value = '';
    hide();
    onPick(c);
  }

  function show(): void {
    const items = matches(input.value);
    if (!items.length) return hide();
    // items[0] resaltado: lo que Enter enviará por defecto siempre es visible.
    highlighted = 0;
    const q = normalize(input.value);
    list.replaceChildren(
      ...items.map((c, i) => {
        const li = document.createElement('li');
        li.id = optionId(i);
        li.setAttribute('role', 'option');
        // Si casa por otro nombre, se enseña: «Países Bajos (Holanda)».
        const alt = normalize(c.name).includes(q) ? undefined : altMatch(c, q);
        li.textContent = alt ? `${c.name} (${alt})` : c.name;
        const active = i === highlighted;
        li.classList.toggle('active', active);
        li.setAttribute('aria-selected', String(active));
        // click y no pointerdown: en táctil, arrastrar la lista para verla
        // entera empieza con un pointerdown y gastaba un intento.
        li.addEventListener('click', () => pick(c));
        return li;
      }),
    );
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', optionId(highlighted));
    // Con el teclado del móvil abierto la lista quedaba debajo de él.
    list.scrollIntoView({ block: 'nearest' });
  }

  input.addEventListener('input', show);
  // Al volver al campo con texto escrito, la lista reaparece sin teclear más.
  input.addEventListener('focus', show);

  // Pulsar en la lista o en «Probar» no le quita el foco al campo: si no, la
  // lista se cerraría antes del click (y con ella lo resaltado con las flechas)
  // y el teclado del móvil se escondería en cada intento.
  form.addEventListener('mousedown', (e) => {
    if (e.target !== input) e.preventDefault();
  });

  input.addEventListener('keydown', (e) => {
    const items = list.querySelectorAll('li');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      setHighlight((highlighted + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
    } else if (e.key === 'Escape') {
      hide();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = matches(input.value);
    if (!items.length) {
      if (input.value.trim()) onNoMatch(input.value);
      return;
    }
    pick(highlighted >= 0 ? items[highlighted] : items[0]);
  });

  input.addEventListener('blur', hide);

  return {
    clear(): void {
      input.value = '';
      hide();
    },
  };
}
