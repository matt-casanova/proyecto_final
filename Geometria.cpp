#include <iostream>
#include <vector>
#include <cstdlib>
#include <iomanip>

using namespace std;

struct Punto {
    long long x, y;
};

long long producto_cruz(Punto A, Punto B) {
    return (A.x * B.y) - (A.y * B.x);
}

double area(const vector<Punto>& poligono) {
    int n = poligono.size();
    long long area_acum = 0;

    // Sumamos el producto cruz de cada par de vértices consecutivos.
    for (int i = 0; i < n; i++) {
        // El módulo hace que después del último vértice volvamos al primero.
        area_acum += producto_cruz(poligono[i], poligono[(i + 1) % n]);
    }

    // La suma representa el doble del área con signo.
    // Usamos 2.0 para conservar resultados como 7.5.
    return abs(area_acum) / 2.0;
}

int main() {
    int m;
    cout << fixed << setprecision(1);

    // Cada caso comienza con la cantidad de vértices. El 0 termina la entrada.
    while (cin >> m && m != 0) {
        vector<Punto> poligono(m);

        for (Punto& p : poligono) {
            cin >> p.x >> p.y;
        }

        cout << area(poligono) << '\n';
    }

    return 0;
}