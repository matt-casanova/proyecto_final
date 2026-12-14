// Fenwick Tree (Binary Indexed Tree). Mismos nombres y misma forma que la version en C++.
//
// "anotar" es opcional: recibe cada instruccion ejecutada. La animacion se arma con esos
// avisos, asi que lo que se ve en pantalla es el algoritmo real y no una simulacion aparte.
const sinAnotar = () => {};

class Fenwick {
  constructor(n) {
    this.n = n;
    this.bit = new Array(n + 1).fill(0); // la posicion 0 no se usa
  }

  actualizar(pos, x, anotar = sinAnotar) {
    anotar('entrar', { pos });
    while (pos <= this.n) {
      anotar('condicion', { pos });
      this.bit[pos] += x;
      anotar('sumar', { pos });
      const salto = pos & -pos;
      anotar('saltar', { pos, salto, destino: pos + salto });
      pos += salto;
    }
    anotar('salir', { pos });
  }

  prefijo(pos, anotar = sinAnotar) {
    let suma = 0;
    anotar('entrar', { pos, suma });
    while (pos > 0) {
      anotar('condicion', { pos, suma });
      suma += this.bit[pos];
      anotar('sumar', { pos, suma });
      const salto = pos & -pos;
      anotar('saltar', { pos, salto, destino: pos - salto, suma });
      pos -= salto;
    }
    anotar('salir', { pos, suma });
    return suma;
  }

  consultar(l, r, anotarR = sinAnotar, anotarL = sinAnotar) {
    return this.prefijo(r, anotarR) - this.prefijo(l - 1, anotarL);
  }
}
