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
        ft[i] += v[i-1];

        if(i + bit_bajo(i) <= N){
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
int main(){
    freopen("input.txt", "r", stdin);
    freopen("output.txt", "w", stdout); 
}