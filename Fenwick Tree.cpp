#include <bits/stdc++.h>
using namespace std;


struct Fenwick {
    int n;
    vector<long long> bit;

    Fenwick(int n){
        this->n = n;
        bit.assign(n + 1, 0);
    }
    
void actualizar(int pos, long long x){
        while(pos <= n){
            bit[pos] += x;
            pos += pos & -pos;
        }
    }

    long long prefijo(int pos){
        long long suma = 0;

        while(pos > 0){
            suma += bit[pos];
            pos -= pos & -pos;
        }

        return suma;
    }
int main(){
    freopen("input.txt", "r", stdin);
    freopen("output.txt", "w", stdout); 
}