#include <bits/stdc++.h>
#include<algorithm>

using namespace std;
int N,k;
int e1,e2;
int respuesta=0;
int inf=100000000;
vector<int> a;
vector<int> b;
vector<vector<array<int,3>>> memo;

int resolver(int fila, int restantes, int anterior){
    if(restantes==0) return 0;
    
    if (restantes > N-fila) return inf;
    

    //si ya lo calcule antes, entonces yala
    if(memo[fila][restantes][anterior] != -1){
        return memo[fila][restantes][anterior];
    }


    //decido saltar la fila
    int res = resolver(fila+1,restantes,0);
    

    if(anterior!=2){
        //¿que me conviene? ¿cerrar la habitacion en a o dejarlo pasar?
        res = min(a[fila] + resolver(fila+1,restantes-1,1),res);
    } 
    if(anterior!=1){
        // ¿que me conviene? ¿cerrar la habitacion en b o dejarlo pasar?
        res = min(b[fila]+ resolver(fila+1,restantes-1,2),res);
    }


    //el res mas optimo
    memo[fila][restantes][anterior] = res;
    return res;
}

int main(){
    freopen("input.txt","r",stdin);
    freopen("output.txt","w",stdout);

     while (cin >> N >> k && (N != 0 || k != 0)) {
        a.resize(N);
        b.resize(N);

        int total = 0;
        for (int i = 0; i < N; i++) {
            cin >> a[i] >> b[i];
            total += a[i] + b[i];
        }

        memo.assign(N, vector<array<int, 3>>(k + 1, {-1, -1, -1}));

        cout << total - resolver(0, k, 0) << '\n';
    }
}