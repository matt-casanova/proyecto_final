#include <bits/stdc++.h>
using namespace std;


int N;
vector<long long> v, ft;

int bit_bajo(int i) {
    return (i & -i);
}

void crear_fenwick_tree(int N){
    ft.assign(N+1,0);
    for(int i=1;i<=N;i++){
        //sumamos el valor del vector original a la posicion correspondiente en el fenwick tree
        ft[i] += v[i-1];
        if(i + bit_bajo(i) <= N){
            //reemplazamos el valor del fenwick tree 
            //en la posicion correspondiente con la suma de los valores anteriores
            ft[i + bit_bajo(i)] += ft[i];
        }
    }
}

long long consulta(int a, int b){
    if(a == 1){
        int i = b;
        long long acum = 0;

        while(i > 0){
            acum += ft[i];
            i -= bit_bajo(i);
        }

        return acum;
    }
    else{
        return consulta(1,b) - consulta(1,a-1);
    }
}

void actualizacion(int pos, long long val){
    long long delta = val - v[pos];

    v[pos] = val;
    pos++;

    while(pos <= N){
        ft[pos] += delta;
        pos += bit_bajo(pos);
    }
}
//main

int main(){
    ios::sync_with_stdio(false);
    cin.tie(NULL);

    int Q;

    cin >> N >> Q;

    for(int i=0;i<N;i++){
        long long x;
        cin >> x;
        v.push_back(x);
    }

    crear_fenwick_tree(N);

    for(int i=0;i<Q;i++){
        char tipo;
        cin >> tipo;

        if(tipo == 'U'){
            int p;
            long long x;

            cin >> p >> x;

            actualizacion(p-1, v[p-1] + x);
        }

        else if(tipo == 'Q'){
            int l, r;

            cin >> l >> r;

            cout << consulta(l,r) << '\n';
        }
    }

    return 0;
}

