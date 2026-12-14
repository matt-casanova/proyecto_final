// Fenwick Tree: mismas funciones, nombres e indices que "Fenwick Tree.cpp".
// v empieza en 0 y ft empieza en 1, igual que en C++.
//
// "anotar" es opcional: recibe cada instruccion ejecutada. La animacion se arma con esos
// avisos, asi que lo que se ve en pantalla es el algoritmo real y no una simulacion aparte.
const sinAnotar = () => {};

const bit_bajo = (i) => i & -i;

class Fenwick {
  constructor(v, anotar = sinAnotar) {
    this.N = v.length;
    this.v = v.slice();
    this.crear_fenwick_tree(anotar);
  }

  crear_fenwick_tree(anotar) {
    const { N, v } = this;
    const ft = new Array(N + 1).fill(0);
    this.ft = ft;
    anotar('vaciar', {}, this);

    for (let i = 1; i <= N; i++) {
      ft[i] += v[i - 1];
      anotar('propio', { i }, this);

      const destino = i + bit_bajo(i);
      if (destino <= N) {
        ft[destino] += ft[i];
        anotar('pasar', { i, destino }, this);
      } else {
        anotar('sinPadre', { i, destino }, this);
      }
    }
  }

  consulta(a, b, anotar = sinAnotar) {
    const { ft } = this;
    if (a === 1) {
      let i = b;
      let acum = 0;
      anotar('iniciar', { b, i, acum });

      while (i > 0) {
        anotar('condicion', { b, i, acum });
        acum += ft[i];
        anotar('sumar', { b, i, acum });
        const destino = i - bit_bajo(i);
        anotar('saltar', { b, i, acum, destino });
        i = destino;
      }

      anotar('devolver', { b, i, acum });
      return acum;
    }
    anotar('dividir', { a, b });
    return this.consulta(1, b, anotar) - this.consulta(1, a - 1, anotar);
  }

  // pos empieza en 0 y val es el valor nuevo, no lo que se suma
  actualizacion(pos, val, anotar = sinAnotar) {
    const { N, v, ft } = this;
    const delta = val - v[pos];
    anotar('delta', { pos, val, delta });
    v[pos] = val;
    anotar('valor', { pos, val, delta });
    pos++;
    anotar('ajuste', { pos, val, delta });

    while (pos <= N) {
      anotar('condicion', { pos, val, delta });
      ft[pos] += delta;
      anotar('sumar', { pos, val, delta });
      const destino = pos + bit_bajo(pos);
      anotar('saltar', { pos, val, delta, destino });
      pos = destino;
    }
    anotar('salir', { pos, val, delta });
  }
}
