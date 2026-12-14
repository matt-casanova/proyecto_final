// Piezas compartidas por todas las paginas: utilidades, lectura de datos y reproductor.

const $ = (id) => document.getElementById(id);

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

const SVG = 'http://www.w3.org/2000/svg';

function crearSvg(etiqueta, atributos, texto) {
  const el = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) el.setAttribute(nombre, valor);
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// Un solo formateador reutilizado: crear uno por llamada es muy lento
const FORMATO = new Intl.NumberFormat('es-BO', { useGrouping: 'always' });
const num = (v) => FORMATO.format(v).replace('-', '−');
const conSigno = (v) => (v > 0 ? '+' : '') + num(v);

// Campo vacio -> NaN, para que no se confunda con 0
const leerCampo = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));

function ponerError(id, texto) {
  $(id).textContent = texto || '';
  $(id).hidden = !texto;
}

// Recorre un texto separado por espacios o saltos de linea, como hace cin
function crearLector(texto) {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  let k = 0;
  return {
    quedan: () => k < partes.length,
    ver: () => partes[k],
    palabra: () => partes[k++],
    entero(que) {
      if (k >= partes.length) throw new Error(`Falta ${que}.`);
      const t = partes[k++];
      if (!/^[+-]?\d+$/.test(t)) throw new Error(`Se esperaba ${que} y se encontró "${t}".`);
      return Number(t);
    },
  };
}

// Codigo con una linea resaltada por funcion. "principal" es la que se esta ejecutando;
// las demas quedan en espera hasta que esa termine. "espera" marca ademas la linea donde
// aguarda otra llamada de la misma funcion, cuando es recursiva.
function pintarCodigo(zona, codigo, funciones, lineas, espera = {}) {
  const principal = funciones.at(-1);
  zona.replaceChildren(...funciones.map((fn) => {
    const pre = crear('pre');
    codigo[fn].forEach((linea, i) => {
      let clase = espera[fn] === i ? 'en-espera' : '';
      if (lineas[fn] === i) {
        clase = fn === principal || lineas[principal] === undefined ? 'actual' : 'en-espera';
      }
      pre.append(crear('span', clase, linea));
    });
    return pre;
  }));
}

function pintarVariables(zona, variables) {
  zona.replaceChildren(...variables.map(([nombre, valor]) => {
    const par = crear('div');
    par.append(crear('dt', '', nombre), crear('dd', '', valor));
    return par;
  }));
}

// Centra un elemento dentro de su marco deslizable si quedo fuera de la vista
function acercar(marco, el) {
  const r = el.getBoundingClientRect();
  const m = marco.getBoundingClientRect();
  if (r.left < m.left || r.right > m.right) marco.scrollLeft += r.left + r.width / 2 - (m.left + m.width / 2);
  if (r.top < m.top || r.bottom > m.bottom) marco.scrollTop += r.top + r.height / 2 - (m.top + m.height / 2);
}

const CONTROLES = `
  <button type="button" data-r="inicio" aria-label="Ir al inicio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5l-9 7 9 7z"/></svg></button>
  <button type="button" data-r="atras" aria-label="Paso anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5l-9 7 9 7z"/></svg></button>
  <button type="button" data-r="reproducir" class="grande" aria-label="Reproducir"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5l11 7-11 7z"/><path class="i-pausa" d="M8 5v14M16 5v14"/></svg></button>
  <button type="button" data-r="adelante" aria-label="Paso siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l9 7-9 7z"/></svg></button>
  <button type="button" data-r="final" aria-label="Ir al final"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l9 7-9 7z"/></svg></button>
  <input type="range" data-r="linea" min="0" max="0" value="0" aria-label="Paso de la animación">
  <span class="contador" data-r="contador"></span>
  <label class="velocidad">Velocidad
    <select data-r="velocidad"><option value="2200">0,5×</option><option value="1100" selected>1×</option><option value="550">2×</option><option value="275">4×</option></select>
  </label>`;

// Maneja el avance por una lista de pasos. No sabe que se dibuja: solo llama a
// dibujar(k, esUltimo) cada vez que cambia de paso.
class Reproductor {
  constructor(zona, dibujar) {
    zona.innerHTML = CONTROLES;
    this.partes = {};
    zona.querySelectorAll('[data-r]').forEach((el) => { this.partes[el.dataset.r] = el; });
    this.dibujar = dibujar;
    this.total = 1;
    this.k = 0;
    this.temporizador = null;

    const p = this.partes;
    p.inicio.addEventListener('click', () => this.moverA(0));
    p.atras.addEventListener('click', () => this.moverA(this.k - 1));
    p.adelante.addEventListener('click', () => this.moverA(this.k + 1));
    p.final.addEventListener('click', () => this.moverA(this.total - 1));
    p.reproducir.addEventListener('click', () => this.alternar());
    p.linea.addEventListener('input', () => this.moverA(Number(p.linea.value)));
    p.velocidad.addEventListener('change', () => { if (this.temporizador) this.programar(); });

    // Flechas para avanzar y retroceder, espacio para reproducir o pausar
    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]') || e.target.closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight') this.moverA(this.k + 1);
      else if (e.key === 'ArrowLeft') this.moverA(this.k - 1);
      else if (e.key === ' ' && !e.target.closest('button, a')) this.alternar();
      else return;
      e.preventDefault();
    });
  }

  cargar(total, { reproducir = false, desde = 0 } = {}) {
    this.pausar();
    this.total = total;
    this.partes.linea.max = total - 1;
    this.irA(desde);
    if (reproducir) this.reproducir();
  }

  irA(k) {
    this.k = Math.max(0, Math.min(k, this.total - 1));
    const ultimo = this.k === this.total - 1;
    const unico = this.total === 1;
    const p = this.partes;
    p.linea.value = this.k;
    p.linea.disabled = p.reproducir.disabled = unico;
    p.contador.textContent = unico ? '' : `Paso ${this.k + 1} de ${this.total}`;
    p.inicio.disabled = p.atras.disabled = this.k === 0;
    p.adelante.disabled = p.final.disabled = ultimo;
    if (ultimo) this.pausar();
    this.dibujar(this.k, ultimo);
  }

  moverA(k) {
    this.pausar();
    this.irA(k);
  }

  programar() {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => {
      this.irA(this.k + 1);
      if (this.temporizador) this.programar(); // irA pausa al llegar al ultimo paso
    }, Number(this.partes.velocidad.value));
  }

  reproducir() {
    if (this.total < 2) return;
    if (this.k === this.total - 1) this.irA(0);
    this.partes.reproducir.classList.add('sonando');
    this.partes.reproducir.setAttribute('aria-label', 'Pausar');
    this.programar();
  }

  pausar() {
    clearTimeout(this.temporizador);
    this.temporizador = null;
    this.partes.reproducir.classList.remove('sonando');
    this.partes.reproducir.setAttribute('aria-label', 'Reproducir');
  }

  alternar() {
    if (this.temporizador) this.pausar();
    else this.reproducir();
  }
}
