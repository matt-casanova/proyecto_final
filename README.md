#Proyecto Final De Algoritmica II

Sistema para Banco Omonte
## Problema B: Monitoreo de Flujo en Ventanillas Omonte

**ID:** `omontetellers`  
**Área:** Estructuras de Datos  
**Algoritmo utilizado:** Fenwick Tree (Binary Indexed Tree)  
**Lenguaje:** C++

### 1. Descripción del problema

El Banco Omonte cuenta con una línea de N ventanillas, cada una con un registro de operaciones procesadas durante la jornada.

El sistema debe permitir realizar dos operaciones:

- **Actualización (`U p x`):** sumar una cantidad `x` de operaciones a la ventanilla `p`. El valor puede ser positivo o negativo, ya que también se permiten correcciones de auditoría.
- **Consulta (`Q l r`):** obtener la suma total de operaciones procesadas desde la ventanilla `l` hasta la ventanilla `r`, incluyendo ambas posiciones.

El objetivo es procesar todas las actualizaciones y consultas de manera eficiente.

### 2. Solución implementada

Para resolver el problema se utilizó la estructura de datos **Fenwick Tree**, también conocida como Binary Indexed Tree (BIT).

Esta estructura permite mantener sumas parciales de un arreglo y realizar actualizaciones y consultas de manera eficiente.

Se eligió Fenwick Tree porque las operaciones solicitadas por el problema consisten en actualizar una posición individual y consultar la suma de un rango.

### 3. Funcionamiento del algoritmo

La implementación utiliza tres operaciones principales:

**a) Actualización (`actualizar`)**

Recibe una posición y una cantidad que debe sumarse. Modifica los bloques del Fenwick Tree que contienen la posición actualizada.

**b) Suma de prefijo (`prefijo`)**

Calcula la suma de todos los elementos desde la primera posición hasta la posición indicada.

**c) Consulta de rango (`consultar`)**

Obtiene la suma de las ventanillas comprendidas entre `l` y `r`, restando dos sumas de prefijo:

`Suma(l, r) = prefijo(r) - prefijo(l - 1)`

### 4. Complejidad algorítmica

| Operación | Complejidad |
|---|---|
| Construcción inicial | O(N log N) |
| Actualización | O(log N) |
| Consulta de prefijo | O(log N) |
| Consulta de rango | O(log N) |
| Espacio utilizado | O(N) |

La complejidad total del procesamiento es **O((N + Q) log N)**, considerando la inicialización mediante actualizaciones individuales.

### 5. Formato de entrada

La entrada está compuesta por:

1. Dos enteros `N` y `Q`, que representan la cantidad de ventanillas y eventos.
2. Una línea con los `N` valores iniciales de las ventanillas.
3. Las siguientes `Q` líneas contienen los eventos de actualización o consulta.

**Restricciones:**

- 1 ≤ N, Q ≤ 200000.
- 0 ≤ ai ≤ 10⁶.
- −10⁶ ≤ x ≤ 10⁶.
- La carga de ninguna ventanilla puede ser negativa después de una actualización.
- 1 ≤ p ≤ N.
- 1 ≤ l ≤ r ≤ N.

### 6. Ejemplo de ejecución

**Entrada:**

```text
5 4
5 8 4 9 6
Q 2 4
U 3 6
Q 2 4
Q 1 5
```

**Salida esperada:**

```text
21
27
38
```

**Explicación:**

- Inicialmente, las ventanillas contienen `[5, 8, 4, 9, 6]`.
- La primera consulta calcula `8 + 4 + 9 = 21`.
- La actualización `U 3 6` suma seis operaciones a la tercera ventanilla.
- El arreglo pasa a ser `[5, 8, 10, 9, 6]`.
- La segunda consulta obtiene `8 + 10 + 9 = 27`.
- La última consulta suma todas las ventanillas y obtiene `38`.

### 7. Tecnologías utilizadas

- C++
- Estructura de datos Fenwick Tree (Binary Indexed Tree).
- Vector para almacenar las sumas parciales.
- Tipo de dato `long long` para manejar sumas de gran magnitud.

### 8. Resultado
La solución permite administrar las operaciones de las ventanillas del Banco Omonte mediante actualizaciones y consultas de rangos eficientes. El uso de Fenwick Tree permite procesar las operaciones en tiempo logarítmico, evitando recorrer todo el arreglo en cada consulta.