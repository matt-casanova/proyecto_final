#include <bits/stdc++.h>
#include<algorithm>

using namespace std;
int N,k;
int e1,e2;
int respuesta=0;
int inf=100000000;
vector<int> a;
vector<int> b;
vector<vector<vector<int>>> memo;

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

    //leer mientras que tanto N como k sean distintos de 0 
    while (cin >> N >> k && (N != 0 || k != 0)) {
        //tanto a como b hazlas de tamaaño fijo N
        a.resize(N);
        b.resize(N);


        //calculamos el valor total de toda la sala
        int total = 0;
        for (int i = 0; i < N; i++) {
            cin >> a[i] >> b[i];
            total += a[i] + b[i];
        }

        //llenar dp de -1
        memo.assign(N + 1, vector<vector<int>>(k + 1, vector<int>(3, -1)));

        
        cout << total - resolver(0, k, 0) << '\n';
    }
}